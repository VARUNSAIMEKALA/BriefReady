import { it, expect } from "vitest";
import {
  extract,
  create,
  init,
  ingest,
  review,
  generate,
  clarify,
  current,
  defaults,
  estimate,
  questions,
  blockers,
} from "../../src/lib/engine";
import { assumptions, finish, schedule } from "../../src/lib/schedule";
import { pricing } from "../../src/lib/commands";
it.each([
  "Need user login and no payments.",
  "We do not need payments but need a login.",
])("limits negation to its clause · %s", (text) => {
  const facts = extract(text);
  expect(facts.find((x) => x.key === "login")?.status).toBe("Confirmed");
  expect(facts.find((x) => x.key === "payment")?.status).toBe("Excluded");
});
it("incrementally attaches exact evidence to a change without duplicating login", () => {
  const w = init(),
    p = create(w, "Auth", "Test", "Need login.");
  const first = p.req[0];
  review(p, first, "Accepted");
  ingest(w, p, "Need login and two-factor authentication.", "WhatsApp");
  expect(p.req).toHaveLength(2);
  expect(p.req[0]).toBe(first);
  expect(p.req[1]).toMatchObject({
    quote: "two-factor authentication",
    mid: p.messages[1].id,
    change: true,
    review: "Pending",
  });
  review(p, p.req[1], "Accepted");
  const brief = generate(p, p.currency);
  for (const r of current(p)) {
    expect(brief).toContain(r.mid);
    expect(brief).toContain("“" + r.quote + "”");
    expect(p.messages.find((m) => m.id === r.mid)?.text).toContain(r.quote);
  }
});
it.each(["Maybe Friday.", "Need an iOS app in 2 weeks."])(
  "requests a date · %s",
  (text) => {
    const p = create(init(), "Calendar", "Test", text);
    if (text.includes("iOS"))
      expect(p.req.some((r) => r.title === "iOS app")).toBe(true);
    const r = p.req.find((r) => r.key === "deadline")!;
    review(p, r, "Accepted");
    expect(r.status).toBe("Ambiguous");
    expect(r.review).toBe("Clarify");
    expect(clarify(p).join(" ")).toContain("exact date");
    expect(assumptions(p, "UTC").target).toBe("");
    expect(blockers(p).length).toBeGreaterThan(0);
  },
);
it("retains both custom outcomes without guessed hours", () => {
  const text =
    "We need facial emotion detection in live video with confidence scores.";
  const p = create(init(), "Video", "Test", text);
  expect(p.req.map((r) => r.title)).toEqual([
    "facial emotion detection in live video",
    "confidence scores",
  ]);
  expect(clarify(p)[0]).toContain("facial emotion");
  expect(p.req.every((r) => text.includes(r.quote) && !r.hours)).toBe(true);
});
it.each([
  "Do not remove payments",
  "Login if the budget permits",
  "Optional login",
  "Not without login",
])("requires human resolution · %s", (text) =>
  expect(extract(text)[0].status).toBe("Ambiguous"),
);
it("keeps both sides of contradictions, budget and deadline revisions", () => {
  const w = init(),
    p = create(w, "Conflict", "Test", "Login. Budget ₹100k. 2027-04-03.");
  p.req.forEach((r) => review(p, r, "Accepted"));
  ingest(w, p, "No login. Budget ₹75k. 2027-04-20.", "Gmail");
  expect(current(p)).toHaveLength(6);
  for (const r of p.req.slice(3)) {
    expect(r.change && !!r.replaces).toBe(true);
    review(p, r, "Accepted");
  }
  expect(current(p)).toHaveLength(3);
  expect(assumptions(p, "UTC")).toMatchObject({
    budget: "75000",
    target: "2027-04-20",
  });
  expect(questions(p)).toContain("hosting");
  expect(p.history[0].req[0].status).toBe("Confirmed");
});
it("uses calendar exceptions, validates rates and isolates currencies", () => {
  const p = create(init(), "Calendar", "Test", "Budget $500.");
  const a = {
    ...assumptions(p, "UTC"),
    start: "2027-01-01",
    holidays: "2027-01-04",
  };
  expect(a.budget).toBe("");
  expect(finish(a, 2)).toBe("2027-01-05");
  expect(schedule.safeParse({ ...a, weekdays: "" }).success).toBe(false);
  for (const rate of [0, -1, 100001, NaN, 2.5])
    expect(pricing.safeParse({ ...defaults, rate }).success).toBe(false);
  expect(
    estimate(80, { ...defaults, team: 2, serial: 0, availability: 50 }).days,
  ).toBe(10);
});
it("pins the currency and reuses a client across projects", () => {
  const w = init(),
    a = create(w, "First", "Client");
  w.profile.currency = "EUR";
  const b = create(w, "Next", "Client");
  expect([a.currency, b.currency]).toEqual(["INR", "EUR"]);
  expect(a.clientId).toBe(b.clientId);
});
it("keeps a booking form distinct from contact and makes unpriced scope explicit", () => {
  const p = create(
    init(),
    "Test",
    "Test",
    "Need a booking form. Budget ₹40k. 2027-06-18. Client handles hosting. Acceptance criteria signed off.",
  );
  p.req.forEach((r) => review(p, r, "Accepted"));
  expect(p.req.filter((r) => r.key === "form")).toHaveLength(0);
  expect(p.req.filter((r) => r.key === "booking")).toHaveLength(1);
  expect(blockers(p)).toEqual(["Review hours for Booking form"]);
});
