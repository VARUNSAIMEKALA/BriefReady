import { it, expect } from "vitest";
import { render } from "../../src/services/render";
import { plainContent } from "../../src/lib/content";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
const text = "Client brief ₹100\nతెలుగు\nनमस्ते";
const rich = plainContent(text);
rich.content[0].content![0].marks = [{ type: "bold" }, { type: "italic" }];
it("renders formatted multilingual PDF with script-specific fonts", async () => {
  const pdf = await render(text, "Draft", "PDF", rich);
  expect(pdf.toString("ascii", 0, 4)).toBe("%PDF");
  const contents = pdf.toString("latin1");
  expect(contents).toMatch(/NotoSansTelugu/);
  expect(contents).toMatch(/NotoSansDevanagari/);
  expect(contents).toMatch(/BoldItalic/);
  if (existsSync("/usr/bin/pdftotext")) {
    const lines = execFileSync("pdftotext", ["-", "-"], {
      input: pdf,
    }).toString();
    expect(lines).toContain("Client brief");
    expect(lines).toContain("₹100");
  }
});
it("exports bold italic runs and Unicode in Word", async () => {
  const buffer = await render(text, "Draft", "DOCX", rich);
  expect(buffer.toString("ascii", 0, 2)).toBe("PK");
  if (existsSync("/usr/bin/unzip")) {
    const file = mkdtempSync(tmpdir() + "/br-doc-") + "/export.docx";
    writeFileSync(file, buffer);
    const xml = execFileSync("unzip", [
      "-p",
      file,
      "word/document.xml",
    ]).toString();
    expect(xml).toMatch(/<w:b[ />]/);
    expect(xml).toMatch(/<w:i[ />]/);
    expect(xml).toContain("తెలుగు");
  }
});
