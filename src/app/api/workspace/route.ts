import { jsonBody } from "@/services/store";
import { schedule } from "@/lib/schedule";
import { deliver } from "@/services/connectors";
import { NextRequest } from "next/server";
import {
  check,
  admin,
  identity,
  unchanged,
  load,
  save,
  secret,
  Failure,
  fail,
  ok,
  remove,
  env,
} from "@/services/store";
import { analyse, compose } from "@/services/ai";
import {
  DOCUMENT_KINDS,
  create,
  questions,
  blockers,
  current,
  generate,
  included,
  deliverable,
  ingest,
  record,
  review,
  uid,
} from "@/lib/engine";
import { command } from "@/lib/commands";
export async function POST(req: NextRequest) {
  try {
    check(req);
    const c = command.parse(await jsonBody(req));
    const { op, text, id, name, fields } = c;
    if (op !== "document" && text.length > 30000)
      throw new Failure("Limit messages to 30,000 characters");
    const who = await identity(req);
    if (op === "demo" || op === "reset")
      throw new Failure("Unknown operation", 400);
    if (
      op !== "read" &&
      who.role !== "owner" &&
      (who.role === "viewer" ||
        (who.role === "member" &&
          ["share", "revoke", "archive"].includes(op)) ||
        ["profile", "delete", "member"].includes(op))
    )
      throw new Failure("Insufficient permissions", 403);
    if (
      op === "read" &&
      c.rev &&
      id === who.id &&
      fields.role === who.role &&
      (await unchanged(who.id, c.rev))
    )
      return ok({ unchanged: true });
    let w = await load(who.id, who.role === "owner", who.email, op !== "read");
    let saved = false;
    if (op !== "read") {
      if (w.rev !== c.rev)
        throw new Failure("Workspace changed. Refresh and retry.", 409);
      if (op === "delete") {
        await remove(who.id, w);
        const res = ok(null);
        res.cookies.delete("br-session");
        return res;
      }
      if (op === "member") {
        if (
          who.id.length !== 36 ||
          !["viewer", "member", "admin", "remove"].includes(text) ||
          id === who.id
        )
          throw new Failure("Select another Supabase account");
        const table = admin().from("workspace_members");
        const { error } = await (text === "remove"
          ? table.delete().eq("workspace_id", who.id).eq("user_id", id)
          : table.upsert({ workspace_id: who.id, user_id: id, role: text }));
        if (error) throw new Failure("Unknown account or invalid membership");
      } else if (op === "client") {
        const client = w.clients.find((x) => x.id === id);
        if (id && !client) throw new Failure("Unknown client", 404);
        if (
          !name ||
          (fields.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email)) ||
          (fields.phone && !/^\d{7,15}$/.test(fields.phone))
        )
          throw new Failure("Check client details");
        const updated = {
          id: id || uid(),
          name,
          email: fields.email || "",
          phone: fields.phone || "",
          archived: fields.archived === "yes",
        };
        if (client) {
          Object.assign(client, updated);
          for (const x of w.projects)
            if (x.clientId === id) {
              x.client = name;
              if (updated.archived) delete x.followup;
              if (
                updated.archived ||
                x.gmail?.email !== updated.email.toLowerCase()
              )
                delete x.gmail;
            }
        } else w.clients.push(updated);
      } else if (op === "profile") {
        for (const [key, max] of Object.entries({
          rate: 100000,
          day: 24,
          team: 100,
          limit: 100,
          followHours: 720,
        }))
          if (
            key in fields &&
            (!Number.isInteger(+fields[key]) ||
              +fields[key] < 1 ||
              +fields[key] > max)
          )
            throw new Failure("Check pricing and availability");
        if ("weekdays" in fields && !/^[0-6]+$/.test(fields.weekdays))
          throw new Failure("Enter weekday numbers from 0 to 6");
        if (fields.timezone) {
          try {
            new Intl.DateTimeFormat("en", { timeZone: fields.timezone });
          } catch {
            throw new Failure("Invalid time zone");
          }
        }
        if (
          "currency" in fields &&
          !["INR", "USD", "EUR", "GBP"].includes(fields.currency)
        )
          throw new Failure("Unsupported currency");
        if (
          Object.keys(fields).some(
            (k) =>
              ![
                "name",
                "role",
                "photo",
                "organisation",
                "experience",
                "skills",
                "technologies",
                "rate",
                "day",
                "team",
                "currency",
                "timezone",
                "weekdays",
                "language",
                "workingHours",
                "limit",
                "followHours",
                "onboarded",
                "auto",
                "ai",
                "collapsed",
                "dark",
              ].includes(k),
          )
        )
          throw new Failure("Protected setting");
        if ("ai" in fields && !["on", "off"].includes(fields.ai))
          throw new Failure("Check AI consent");
        if (fields.auto === "no") for (const p of w.projects) delete p.followup;
        w.profile = { ...w.profile, ...fields };
      } else if (op === "readAll") w.events.forEach((e) => (e.read = true));
      else if (op === "create") {
        if (!name || !c.client)
          throw new Failure("Project and client are required");
        if (fields.analyse === "yes" && !text)
          throw new Failure("Enter a request for analysis");
        if (
          id &&
          !w.clients.some(
            (x) => x.id === id && !x.archived && x.name === c.client,
          )
        )
          throw new Failure("Choose an active client");
        const project = create(w, name, c.client, "", c.channel);
        if (id) project.clientId = id;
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
        if (op === "send") {
          if (
            who.role !== "owner" ||
            who.id.length !== 36 ||
            !text ||
            !["Gmail", "WhatsApp"].includes(c.channel)
          )
            throw new Failure("Authorised owner and channel required", 403);
          const last = p.messages.findLast(
            (m) => m.channel === c.channel && m.external && !m.out,
          );
          if (
            !last?.sender ||
            last.id !== id ||
            p.archived ||
            fields.approved !== "yes" ||
            fields.recipient !== last.sender ||
            !w.clients.some(
              (client) =>
                client.id === p.clientId &&
                !client.archived &&
                (c.channel === "Gmail"
                  ? client.email.toLowerCase() === last.sender &&
                    p.gmail?.threads.includes(last.thread || "")
                  : client.phone === last.sender &&
                    !last.invalidWindow &&
                    last.at <= Date.now() &&
                    Date.now() - last.at < 86400000),
            ) ||
            p.messages.some(
              (m) =>
                m.out &&
                m.text === text &&
                m.delivery &&
                (m.delivery.startsWith("Submitting") || m.replyTo === last.id),
            )
          )
            throw new Failure(
              "Confirm the latest conversation and check previous delivery",
              409,
            );
          const pendingExternal = "pending:" + uid();
          ingest(w, p, text, c.channel, true, pendingExternal);
          const sent = p.messages.at(-1)!;
          const sentId = sent.id;
          sent.replyTo = last.id;
          sent.delivery = "Submitting · verify with provider before retry";
          await save(who.id, w);
          const persistOutcome = async (
            delivery: string,
            label: string,
            externalId?: string,
          ) => {
            for (let attempt = 0; attempt < 3; attempt++) {
              try {
                const targetProject = w.projects.find((x) => x.id === c.pid);
                const targetMsg = targetProject?.messages.find(
                  (m) => m.id === sentId,
                );
                if (targetProject && targetMsg) {
                  if (externalId) targetMsg.external = externalId;
                  targetMsg.delivery = delivery;
                  record(w, targetProject, label, false);
                }
                await save(who.id, w);
                return;
              } catch (err) {
                if (
                  err instanceof Failure &&
                  err.status === 409 &&
                  attempt < 2
                ) {
                  w = await load(who.id, false, who.email, true);
                  continue;
                }
                throw err;
              }
            }
          };
          try {
            const fresh = await load(who.id);
            const currentProject = fresh.projects.find(
              (item) => item.id === p.id,
            );
            if (fresh.rev !== w.rev || !currentProject)
              throw new Failure("Conversation changed", 409);
            const externalId = await deliver(
              who.id,
              currentProject,
              c.channel,
              text,
            );
            await persistOutcome("Submitted", "Message submitted", externalId);
            saved = true;
          } catch {
            await persistOutcome("Unconfirmed", "Delivery not confirmed");
            throw new Failure(
              "Delivery not confirmed. Check provider before retry.",
              502,
            );
          }
        } else if (op === "ask" && text) {
          await compose(w, p, text);
          event("Assistant query");
        } else if (
          op === "dependency" &&
          r &&
          ["Confirmed", "Rejected"].includes(text)
        ) {
          p.reviewedDeps = { ...p.reviewedDeps, [id]: text };
          record(w, p, "Dependency review · " + r.title);
        } else if (op === "constraints") {
          if (
            text.length < 5 ||
            !questions(p).includes(id) ||
            current(p).some((r) => r.key === id)
          )
            throw new Failure("Record your decision against the open question");
          p.req.push({
            id: uid(),
            mid: "",
            key: id,
            quote: "",
            title: text.slice(0, 150),
            status: "Confirmed",
            origin: "Human decision",
            review: "Accepted",
            hours: 0,
            decision: text,
            change: false,
            priority: "High",
          });
          record(w, p, "Human decision · " + text);
        } else if (op === "message" || op === "reply") {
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
          if (r.status === "Ambiguous" && text === "Accepted") {
            if (!fields.decision?.trim() || fields.decision.trim().length < 5)
              throw new Failure("Document the clarification before accepting");
            r.decision = fields.decision;
            r.title = r.decision;
            r.origin = "Human decision";
          }
          if (text === "Edit" && !name) throw new Failure("Provide a title");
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
          const selected = c.selected;
          if (
            !selected ||
            selected.some(
              (k) =>
                !current(p).some(
                  (r) =>
                    deliverable(r) && r.id === k && r.status !== "Excluded",
                ),
            )
          )
            throw new Failure("Invalid scenario");
          schedule.parse(fields);
          p.scenarios.push({
            name,
            hours: current(p)
              .filter((r) => selected.includes(r.id))
              .reduce((sum, r) => sum + r.hours, 0),
            selected,
            settings: fields,
            pricing: c.pricing,
          });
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
          p.documentId = uid();
          p.docSource = "Restored draft v" + id;
          if (p.doc)
            p.documents.push({
              id: p.documentId,
              kind: p.kind,
              doc: p.doc,
              docSource: p.docSource,
              rich: p.rich,
              at: Date.now(),
              scope: p.version + 1,
              version: 1,
            });
          record(w, p, "Restored draft v" + id);
        } else if (op === "generate" || op === "document") {
          if (name && !(DOCUMENT_KINDS as readonly string[]).includes(name))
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
          if (op === "generate") {
            p.documentId = uid();
            p.docSource =
              fields.ai === "yes" ? "AI requested" : "Reviewed template";
            p.doc =
              fields.ai === "yes"
                ? await compose(w, p, p.kind, true)
                : generate(p, p.currency);
            if (fields.ai === "yes") p.docSource = p.source;
          } else {
            if (id && id !== p.documentId)
              throw new Failure("Reopen the active document", 409);
            p.documentId ??= uid();
            p.doc = text;
            p.docSource = p.docSource || "Manual draft";
          }
          p.documents.push({
            id: p.documentId!,
            kind: p.kind,
            doc: p.doc,
            docSource: p.docSource,
            rich: p.rich,
            version:
              p.documents.filter((d) => d.id === p.documentId).length + 1,
            at: Date.now(),
            scope: p.version + 1,
          });
          record(
            w,
            p,
            op === "generate" ? "Document generated" : "Document saved",
          );
        } else if (op === "openDocument") {
          const item = p.documents.findLast(
            (d) => d.id === id && (!c.hours || d.version === c.hours),
          );
          if (!item) throw new Failure("Document missing");
          p.documentId = id;
          p.doc = item.doc;
          p.docSource = item.docSource || "Saved version";
          p.rich = item.rich;
          p.kind = item.kind;
          record(w, p, "Restored document for review");
        } else if (op === "share") {
          const draftOnly = fields.review === "draft";
          if (!draftOnly && blockers(p).length)
            throw new Failure(
              "Resolve pending decisions or send a draft for feedback",
            );
          if (!p.doc && p.documentId)
            throw new Failure("The current document is empty");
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
            p.doc = generate(p, p.currency);
            p.docSource = "Reviewed template";
            p.documentId = uid();
            p.documents.push({
              id: p.documentId,
              doc: p.doc,
              docSource: p.docSource,
              kind: p.kind,
              at: Date.now(),
              scope: p.version + 1,
              version: 1,
            });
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
              currency: p.currency,
              draftOnly,
              projectName: p.name,
              clientName: p.client,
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
          for (const item of included(a).filter(deliverable))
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
          ["Manual", "Assisted", "Assisted follow-up"].includes(text)
        ) {
          p.mode = text;
          if (text !== "Assisted follow-up") delete p.followup;
          event("Mode · " + text);
        } else if (op === "archive") {
          p.archived = !p.archived;
          delete p.gmail;
          delete p.followup;
        } else if (op === "seen") p.unread = false;
        else throw new Failure("Invalid action");
      }
      if (!saved) await save(who.id, w);
    }
    if (who.role !== "owner")
      for (const project of w.projects) delete project.gmail;
    if (who.role === "viewer" || who.role === "member") {
      for (const project of w.projects)
        project.links.forEach((link, idx) => {
          link.token = "private-" + link.version + "-" + idx;
          delete link.asset;
        });
    }
    const res = ok({
      ...w,
      role: who.role,
      workspaceId: who.id,
      baseUrl: env.NEXT_PUBLIC_APP_URL || "",
      local: who.id.length === 64,
      aiLimits: {
        requests: Number(env.AI_DAILY_REQUEST_LIMIT || 30),
        tokens: Number(env.AI_DAILY_TOKEN_LIMIT || 100000),
      },
      providers: {
        Gemini: !!env.GEMINI_API_KEY,
        Gmail: !!(
          env.GOOGLE_CLIENT_ID &&
          env.GOOGLE_CLIENT_SECRET &&
          env.GOOGLE_REDIRECT_URI &&
          env.INTEGRATION_ENCRYPTION_KEY
        ),
        WhatsApp: !!(
          env.WHATSAPP_ACCESS_TOKEN &&
          env.META_APP_SECRET &&
          env.META_GRAPH_VERSION &&
          env.WHATSAPP_PHONE_NUMBER_ID &&
          env.WHATSAPP_VERIFY_TOKEN
        ),
        Ollama: !!env.LOCAL_AI_URL,
        Transcription: !!env.LOCAL_TRANSCRIPTION_URL,
      },
    });
    return res;
  } catch (e) {
    return fail(e);
  }
}
