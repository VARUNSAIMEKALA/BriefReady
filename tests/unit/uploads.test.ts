import { it, expect } from "vitest";
import { read } from "../../src/lib/files";
it("keeps UTF-8 multilingual text intact", async () => {
  expect(await read(new File(["Login चाहिए కావాలి"], "brief.txt"))).toBe(
    "Login चाहिए కావాలి",
  );
});
it.each([
  ["test.txt", "text/plain", "binary\0data"],
  ["test.exe", "text/plain", "wrong type"],
  ["test.txt", "application/pdf", "%PDF-1.5"],
])("rejects mismatched upload %s", async (name, type, data) => {
  await expect(read(new File([data], name, { type }))).rejects.toThrow();
});
it("extracts an exported DOCX with Telugu and Hindi text", async () => {
  const { render } = await import("../../src/services/render");
  const data = await render("నమస్తే नमस्ते", "Draft", "DOCX");
  expect(await read(new File([new Uint8Array(data)], "brief.docx"))).toContain(
    "నమస్తే नमस्ते",
  );
});
