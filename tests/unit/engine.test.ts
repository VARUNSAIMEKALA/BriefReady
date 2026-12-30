import { seeded, examples, reply } from "./fixtures";
import { describe, it, expect } from "vitest";
import {
  ingest,
  review,
  current,
  included,
  readiness,
  extract,
  estimate,
  defaults,
  money,
  dependencies,
  questions,
  cost,
} from "../../src/lib/engine";
describe("Evidence and review", () => {
  it("keeps exclusions out of deliverables", () => {
    const p = seeded().projects[0];
    expect(included(p).map((x) => x.title)).toEqual([
      "three-page website",
      "Home page",
      "Menu page",
      "Contact page",
      "Client provides photos · awaiting assets",
    ]);
    expect(current(p).find((r) => r.key === "ordering")?.status).toBe(
      "Excluded",
    );
    expect(p.req.find((r) => r.key === "form")).toBeUndefined();
    expect(p.req.find((r) => r.key === "deadline")?.status).toBe("Ambiguous");
    expect(questions(p)).toContain("menuOwner");
  });
  it("resolves multiple answers while retaining a proposed reversal", () => {
    const w = seeded(),
      p = w.projects[0],
      initial = cost(p);
    ingest(w, p, reply, "WhatsApp");
    expect(questions(p)).toEqual(["budget", "hosting", "acceptance", "style"]);
    const change = p.req.find((r) => r.change)!;
    expect(change.key).toBe("ordering");
    expect(dependencies(change)).toContain("Merchant account");
    expect(cost(p)).toEqual(initial);
    review(p, change, "Rejected");
    expect(current(p).find((x) => x.key === "ordering")?.status).toBe(
      "Excluded",
    );
    expect(cost(p)).toEqual(initial);
  });
  it("rejects duplicate text and invalid quotes", () => {
    const w = seeded(),
      p = w.projects[0];
    expect(() => ingest(w, p, examples[0][2], "WhatsApp")).toThrow("Duplicate");
    expect(() =>
      ingest(w, p, "Hi", "Manual", false, undefined, extract("payments")),
    ).toThrow("Unsupported");
  });
  it("stops automatic messages on takeover", () => {
    const w = seeded(),
      p = w.projects[0];
    p.mode = "Assisted follow-up";
    w.profile.auto = "yes";
    ingest(w, p, "Include blog", "Manual");
    expect(p.followup?.message).toContain("budget");
    p.mode = "Manual";
    delete p.followup;
    ingest(w, p, "Add chat", "Manual");
    expect(p.followup).toBeUndefined();
    expect(p.messages.filter((x) => x.out)).toHaveLength(0);
  });
  it("handles empty readiness", () =>
    expect(readiness({ ...seeded().projects[0], req: [] }).percent).toBeNull());
  it("uses minor units and sequential testing", () => {
    expect(
      estimate(40, {
        ...defaults,
        rate: 10.15,
        testing: 8,
        external: 100,
        team: 2,
      }),
    ).toMatchObject({ labor: 48720, risk: 5872, total: 64592, days: 5 });
    expect(money(64592)).toContain("645.92");
  });
  const fixtures = [
    "online ordering",
    "payments",
    "login",
    "gallery",
    "search",
    "blog",
    "dashboard",
    "booking",
    "chat",
    "notifications",
  ].flatMap((feature) =>
    [
      ["No ", "Excluded"],
      ["Without ", "Excluded"],
      ["Add ", "Confirmed"],
      ["Maybe ", "Ambiguous"],
      ["We want ", "Confirmed"],
    ].map(([prefix, status]) => [prefix + feature, status]),
  );
  it.each(fixtures)("%s → %s", (input, status) =>
    expect(extract(input)[0].status).toBe(status),
  );
});
