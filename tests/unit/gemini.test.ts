import { it, expect, vi, afterEach } from "vitest";
import { analyse, compose } from "../../src/services/ai";
import { create, init, review } from "../../src/lib/engine";
vi.mock("../../src/services/store", () => ({
  hash: (s: string) => s,
  env: { GEMINI_API_KEY: "test-only", GEMINI_MODEL: "test-model" },
}));
afterEach(() => vi.unstubAllGlobals());
const response = (result: object) =>
  Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }],
  });
it("uses Gemini JSON envelope and links questions, dependencies and documents to project evidence", async () => {
  const w = init(),
    p = create(w, "Website", "Client", "Need booking.");
  const citations = [{ id: p.messages[0].id, quote: "booking" }];
  const network = vi
    .fn()
    .mockResolvedValueOnce(
      response({
        requirements: [
          {
            messageId: "input",
            title: "Reports",
            key: "reports",
            quote: "reports",
            status: "Confirmed",
            question: "Which export?",
            risk: "Confirm access",
            needs: ["Access control"],
            hours: 24,
          },
        ],
      }),
    )
    .mockResolvedValueOnce(
      response({ answer: "Booking was requested.", citations }),
    )
    .mockResolvedValueOnce(response({ answer: "Booking brief", citations }));
  w.profile.ai = "on";
  vi.stubGlobal("fetch", network);
  const facts = await analyse(w, p, "Add reports");
  expect(network.mock.calls[0][0]).toContain("/test-model:generateContent");
  expect(network.mock.calls[0][1].headers["x-goog-api-key"]).toBe("test-only");
  expect(facts[0]).toMatchObject({
    question: "Which export?",
    hours: 0,
    needs: ["Access control"],
  });
  expect(p.source).toBe("Gemini");
  await compose(w, p, "What is requested?");
  expect(p.answer?.citations).toEqual(citations);
  review(p, p.req[0], "Accepted");
  const doc = await compose(w, p, "Project Brief", true);
  expect(doc).toContain("Booking brief");
  expect(doc).toContain(p.messages[0].id);
  expect(doc).toContain("Evidence register");
});
it("rejects foreign citations and never publishes unsupported assistant content", async () => {
  const w = init(),
    p = create(w, "One", "Client", "Need booking.");
  w.profile.ai = "on";
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      response({
        answer: "Invented",
        citations: [{ id: crypto.randomUUID(), quote: "booking" }],
      }),
    ),
  );
  await compose(w, p, "What is requested?");
  expect(p.answer?.text).toMatch(/Insufficient/);
  expect(p.answer?.citations).toHaveLength(0);
});
it.each([
  ["We need login", "budget", "Budget $5000", "login"],
  ["Enable booking", "deadline", "Launch tomorrow", "booking"],
  ["Need search", "login", "Biometric login", "search"],
  ["Login चाहिए", "approval", "Client approved", "Login"],
])(
  "rejects unsupported claims even with a literal quote in %s",
  async (text, key, title, quote) => {
    const w = init(),
      p = create(w, "Web", "Client");
    w.profile.ai = "on";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        response({
          requirements: [
            { messageId: "input", key, title, quote, status: "Confirmed" },
          ],
        }),
      ),
    );
    const facts = await analyse(w, p, text);
    expect(facts.some((f) => f.title === title)).toBe(false);
  },
);
it.each(["Login चाहिए या नहीं?", "login కావాలా?", "Maybe include login?"])(
  "leaves mixed questions unresolved · %s",
  async (text) => {
    const w = init(),
      p = create(w, "Web", "Client");
    w.profile.ai = "on";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        response({
          requirements: [
            {
              messageId: "input",
              key: "login",
              title: "Login",
              quote: text,
              status: "Confirmed",
            },
          ],
        }),
      ),
    );
    expect((await analyse(w, p, text))[0].status).toBe("Ambiguous");
  },
);
