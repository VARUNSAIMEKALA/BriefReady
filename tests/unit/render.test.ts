import { it, expect } from "vitest";
import { render } from "../../src/services/render";
import { plainContent } from "../../src/lib/content";
import { inflateRawSync } from "node:zlib";
function readZipEntry(zip: Buffer, targetName: string) {
  let offset = 0;
  while (offset + 30 <= zip.length && zip.readUInt32LE(offset) === 0x04034b50) {
    const method = zip.readUInt16LE(offset + 8);
    const compSize = zip.readUInt32LE(offset + 18);
    const nameLen = zip.readUInt16LE(offset + 26);
    const extraLen = zip.readUInt16LE(offset + 28);
    const name = zip.subarray(offset + 30, offset + 30 + nameLen).toString("utf8");
    const dataStart = offset + 30 + nameLen + extraLen;
    const data = zip.subarray(dataStart, dataStart + compSize);
    if (name === targetName) {
      return (method === 8 ? inflateRawSync(data) : data).toString("utf8");
    }
    offset = dataStart + compSize;
  }
  throw new Error("Entry not found in DOCX: " + targetName);
}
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
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = pdfjs.getDocument({ data: new Uint8Array(pdf), useSystemFonts: false });
  const doc = await task.promise;
  try {
    const page = await doc.getPage(1);
    const extracted = (await page.getTextContent()).items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    expect(extracted).toContain("Client brief");
    expect(extracted).toContain("₹100");
  } finally {
    await task.destroy();
  }
});
it("exports bold italic runs and Unicode in Word", async () => {
  const buffer = await render(text, "Draft", "DOCX", rich);
  expect(buffer.toString("ascii", 0, 2)).toBe("PK");
  const xml = readZipEntry(buffer, "word/document.xml");
  expect(xml).toMatch(/<w:b[ />]/);
  expect(xml).toMatch(/<w:i[ />]/);
  expect(xml).toContain("తెలుగు");
});
