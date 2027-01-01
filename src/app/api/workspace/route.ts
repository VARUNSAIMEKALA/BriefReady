import { NextRequest } from "next/server";
import {
  check,
  identity,
  unchanged,
  load,
  save,
  secret,
  Failure,
  fail,
  ok,
  remove,
  jsonBody,
} from "@/backend/services/store";
import { aiLimits, providerStatus } from "@/backend/config/env";
import { analyse } from "@/backend/services/ai";
import {
  DOCUMENT_KINDS,
  create,
  generate,
  included,
  ingest,
  init,
  record,
  review,
  safeHttpsUrl,
  uid,
} from "@/shared/engine";
import { command } from "@/shared/commands";
export async function POST(req: NextRequest) {
  try {
    check(req);
    const c = command.parse(await jsonBody(req));
    const { op, text, id, name, fields } = c;
    const who = await identity(req, op === "demo");
    if (
      op === "read" &&
      c.rev !== undefined &&
      (await unchanged(who.id, c.rev))
    )
      return ok({ unchanged: true });
    let w = await load(who.id, true, {
      name: who.name,
      email: who.email,
      avatar: who.avatar,
    });
    if (op !== "read" && op !== "demo") {
      if (w.rev !== c.rev)
        throw new Failure("Workspace changed. Refresh and retry.", 409);
      if (op === "delete") {
        await remove(who.id, w);
        const res = ok(null);
        res.cookies.delete("br-demo");
        return res;
      }
      if (op === "reset" && w.demo) w = { ...init(true), rev: w.rev };
      else if (op === "profile") {
        for (const [key, max] of Object.entries({
          rate: 100000,
          day: 24,
          team: 100,
          limit: 100,
        }))
          if (
            key in fields &&
            (!Number.isInteger(+fields[key]) ||
              +fields[key] < 1 ||
              +fields[key] > max)
          )
            throw new Failure("Check pricing and availability");
        if (fields.timezone) {
          try {
            new Intl.DateTimeFormat("en", { timeZone: fields.timezone });
          } catch {
            throw new Failure("Invalid time zone");
          }
        }
        if ("weekdays" in fields && fields.weekdays && !/^[0-6]+$/.test(fields.weekdays))
          throw new Failure("Enter weekday numbers from 0 to 6");
        if (fields.photo && !safeHttpsUrl(fields.photo))
          throw new Failure("Photo URL must start with https://");
        if (
          "currency" in fields &&
          !["INR", "USD", "EUR", "GBP"].includes(fields.currency)
        )
          throw new Failure("Unsupported currency");
        if (["tokens", "usageDay", "requests"].some((k) => k in fields))
          throw new Failure("Protected setting");
        w.profile = { ...w.profile, ...fields };
      } else if (op === "readAll") w.events.forEach((e) => (e.read = true));
      else if (op === "create") {
        if (!name || !c.client)
          throw new Failure("Project and client are required");
        const project = create(w, name, c.client, "", c.channel);
        if (text)
          ingest(
            w,
            project,
            text,
            c.channel,
            false,
            undefined,
            await analyse(w, project, text),
          );
      } else {
        const p = w.projects.find((x) => x.id === c.pid);
        if (!p) throw new Failure("Project not found", 404);
        const r = p.req.find((x) => x.id === id);
        const event = (label: string) => record(w, p, label, false);
        if (op === "message" || op === "reply") {
          if (!text) throw new Failure("Enter a message");
          if (
            p.messages.some(
              (m) =>
                m.out === (op === "reply") &&
                m.text.trim().toLowerCase() === text.toLowerCase(),
            )
          )
            throw new Failure("Duplicate message", 409);
          ingest(
            w,
            p,
            text,
            c.channel,
            op === "reply",
            undefined,
            op === "reply" ? [] : await analyse(w, p, text),
            p.source === "Local rules" ? "Client" : "Analysis",
          );
        } else if (op === "manual" && name) {
          const m = p.messages.find((m) => m.id === id);
          if (!text || !m?.text.includes(text))
            throw new Failure("Select an exact quote");
          p.req.push({
            id: uid(),
            key: uid(),
            title: name,
            quote: text,
            mid: id,
            hours: c.hours,
            review: "Pending",
            status: "Confirmed",
            origin: "Manual",
            change: p.links.some((l) => l.state === "Approved"),
            priority: "Medium",
          });
          record(w, p, "Manual requirement added");
        } else if (
          op === "review" &&
          r &&
          [
            "Accepted",
            "Rejected",
            "Clarify",
            "Future",
            "Negotiate",
            "Excluded",
            "Edit",
          ].includes(text)
        ) {
          if (text === "Edit" && name) {
            r.title = name;
            r.hours = c.hours;
            r.origin = "Edited";
            r.priority = fields.priority || r.priority;
          } else if (text === "Excluded") {
            r.status = "Excluded";
            review(p, r, "Accepted");
          } else if (text !== "Edit") review(p, r, text);
          record(w, p, text + " · " + r.title);
        } else if (op === "price") {
          p.pricing = c.pricing;
          record(w, p, "Estimate updated");
        } else if (op === "scenario" && name) {
          p.scenarios.push({ name, hours: c.hours, pricing: c.pricing });
          event("Scenario saved");
        } else if (op === "deleteScenario") {
          if (
            !Number.isInteger(c.hours) ||
            c.hours < 0 ||
            c.hours >= p.scenarios.length
          )
            throw new Failure("Scenario not found", 404);
          p.scenarios.splice(c.hours, 1);
          event("Scenario deleted");
        } else if (op === "dismissQuestion" && id) {
          p.dismissedQuestions = Array.from(
            new Set([...(p.dismissedQuestions || []), id]),
          );
          event("Question dismissed");
        } else if (op === "clientContact") {
          if (
            fields.email &&
            !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email)
          )
            throw new Failure("Check client email");
          if (fields.phone && !/^\d{7,15}$/.test(fields.phone))
            throw new Failure("Use international digits only for phone");
          p.clientEmail = fields.email || "";
          p.clientPhone = fields.phone || "";
          event("Client contact updated");
        } else if (op === "restore") {
          const old = p.history.find((h) => h.version === Number(id));
          if (!old) throw new Failure("Unknown version");
          Object.assign(
            p,
            structuredClone({
              req: old.req,
              pricing: old.pricing,
              doc: old.doc,
              rich: old.rich,
              kind: old.kind,
            }),
          );
          record(w, p, "Restored draft v" + id);
        } else if (op === "generate" || op === "document") {
          if (
            name &&
            !(DOCUMENT_KINDS as readonly string[]).includes(name)
          )
            throw new Failure("Unsupported document type");
          p.rich = op === "generate" ? undefined : c.rich;
          if (
            p.rich &&
            p.rich.content
              .map((n) => n.content?.map((t) => t.text).join("") || "")
              .join("\n")
              .trim() !== text
          )
            throw new Failure(
              "Text and formatting differ. Use simple paragraphs.",
            );
          p.kind = name || p.kind;
          p.doc = op === "generate" ? generate(p, w.profile.currency) : text;
          record(
            w,
            p,
            op === "generate" ? "Document generated" : "Document saved",
          );
        } else if (op === "share") {
          if (!included(p).length)
            throw new Failure("Accept at least one requirement first");
          if (
            p.doc &&
            !["Document generated", "Document saved"].includes(
              p.history.at(-1)?.label || "",
            )
          )
            throw new Failure(
              "Scope changed. Regenerate or update the document first.",
            );
          if (!p.doc) {
            p.doc = generate(p, w.profile.currency);
            record(w, p, "Document generated");
          }
          if (
            p.links.some(
              (l) =>
                l.version === p.version &&
                ["Pending", "Approved"].includes(l.state),
            )
          )
            throw new Failure("Version already shared");
          p.links.unshift(
            structuredClone({
              version: p.version,
              req: p.req,
              doc: p.doc,
              rich: p.rich,
              kind: p.kind,
              pricing: p.pricing,
              currency: w.profile.currency || "INR",
              token: who.id + "." + secret(),
              expires: Date.now() + 604800000,
              state: "Pending",
              comment: "",
              time: 0,
            }),
          );
          event("Approval requested");
        } else if (op === "revoke") {
          const link = p.links.find((l) => l.token === id);
          if (!link) throw new Failure("Invalid link");
          link.expires = 0;
          if (link.state === "Pending") link.state = "Revoked";
          event("Link revoked");
        } else if (op === "tasks") {
          const a = p.links.find((l) => l.state === "Approved");
          if (!a) throw new Failure("Client approval required");
          for (const item of included(a).filter(
            (x) =>
              ![
                "deadline",
                "budget",
                "photos",
                "menuOwner",
                "acceptance",
              ].includes(x.key),
          ))
            if (!p.tasks.some((t) => t.rid === item.id))
              p.tasks.push({
                id: uid(),
                rid: item.id,
                title: item.title,
                stage: "Backlog",
                owner: "",
                due: "",
                criteria: "Verify against: " + item.quote,
              });
          event("Tasks generated from v" + a.version);
        } else if (op === "task") {
          const t = p.tasks.find((t) => t.id === id);
          if (!t) throw new Failure("Unknown task");
          Object.assign(t, {
            stage: c.stage,
            owner: fields.owner ?? t.owner,
            due: fields.due ?? t.due,
            criteria: fields.criteria ?? t.criteria,
          });
          event(t.title + " · " + t.stage);
        } else if (
          op === "mode" &&
          ["Manual", "Assisted", "Autopilot"].includes(text)
        ) {
          p.mode = text;
          event("Mode · " + text);
        } else if (op === "archive") p.archived = !p.archived;
        else if (op === "seen") p.unread = false;
        else throw new Failure("Invalid action");
      }
      await save(who.id, w);
    }
    const res = ok({
      ...w,
      providers: providerStatus(),
      aiLimits: aiLimits(),
      authProvider: who.provider || (w.demo ? "demo" : "email"),
      userEmail: who.email || "",
      userAvatar: who.avatar || w.profile.photo || "",
    });
    if (who.cookie && op === "demo")
      res.cookies.set("br-demo", who.cookie, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 2592000,
        secure: req.nextUrl.protocol === "https:",
      });
    return res;
  } catch (e) {
    return fail(e);
  }
}
