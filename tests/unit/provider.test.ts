import { it, expect, vi, afterEach } from "vitest";
import { create, init } from "../../src/shared/engine";
import { analyse } from "../../src/backend/services/ai";
vi.mock("../../src/backend/services/store", () => ({
  env: { LOCAL_AI_URL: "http://localhost:11434" },
  hash: (s: string) => s,
}));
afterEach(() => vi.unstubAllGlobals());
function setup(
  overrides: Partial<Record<"messageId" | "quote" | "status", string>>,
) {
  const w = init(false),
    p = create(w, "Test", "Mira");
  const requirement = {
    messageId: "input",
    title: "Ordering",
    key: "ordering",
    hours: 20,
    quote: "online ordering",
    status: "Excluded",
    ...overrides,
  };
  const fetch = vi.fn(async () =>
    Response.json({
      response: JSON.stringify({ requirements: [requirement] }),
    }),
  );
  vi.stubGlobal("fetch", fetch);
  return { w, p, fetch };
}
it.each([
  { messageId: "other" },
  { quote: "invented" },
  { status: "Confirmed" },
])("falls back on unsafe evidence %j", async (invalid) => {
  const { w, p, fetch } = setup(invalid);
  const facts = await analyse(w, p, "No online ordering.");
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(p.source).toMatch(/local rules used/);
  expect(facts[0].status).toBe("Excluded");
});
it("caches validated responses only within the same project", async () => {
  const { w, p, fetch } = setup({});
  const text = "No online ordering.";
  await analyse(w, p, text);
  expect(p.source).toBe("Ollama");
  await analyse(w, p, text);
  expect(fetch).toHaveBeenCalledTimes(1);
  await analyse(w, create(w, "Other", "Riya"), text);
  expect(fetch).toHaveBeenCalledTimes(2);
});
it("keeps demo text local even with a configured provider", async () => {
  const { fetch } = setup({});
  const w = init(true);
  await analyse(w, w.projects[0], "Our first website");
  expect(fetch).not.toHaveBeenCalled();
});
