import {
  Document,
  Page,
  Text,
  Font,
  renderToBuffer,
} from "@react-pdf/renderer";
import * as Word from "docx";
import { Content, plainContent } from "@/lib/content";
const families = ["NotoSans", "NotoSansTelugu", "NotoSansDevanagari"];
for (const family of families) {
  const folder = family
    .replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())
    .slice(1);
  for (const bold of [false, true])
    for (const italic of [false, true]) {
      const face =
        (bold ? "700Bold" : "400Regular") +
        (italic && family === "NotoSans" ? "_Italic" : "");
      Font.register({
        family,
        src:
          process.cwd() +
          "/node_modules/@expo-google-fonts/" +
          folder +
          "/" +
          face +
          "/" +
          family +
          "_" +
          face +
          ".ttf",
        fontWeight: bold ? 700 : 400,
        fontStyle: italic ? "italic" : "normal",
      });
    }
}
export async function render(
  text: string,
  label: string,
  format: string,
  rich?: Content,
) {
  const title = "BriefReady   /   " + label;
  const rows = (rich || plainContent(text)).content.map(
    (p) =>
      p.content?.map((t) => {
        const m = t.marks?.map((x) => x.type) || [];
        return {
          text: t.text,
          bold: m.includes("bold"),
          italics: m.includes("italic"),
          strike: m.includes("strike"),
          underline: m.includes("underline"),
          code: m.includes("code"),
        };
      }) || [],
  );
  if (format === "PDF")
    return renderToBuffer(
      <Document>
        <Page
          size="A4"
          style={{
            fontFamily: families,
            fontSize: 11,
            padding: 54,
            lineHeight: 1.55,
            color: "#08122F",
          }}
        >
          <Text fixed style={{ color: "#80562E", marginBottom: 24 }}>
            {title}
          </Text>
          {rows.map((line, i) => (
            <Text key={i} style={{ marginBottom: 6 }}>
              {line.length
                ? line
                    .flatMap((t) =>
                      t.text
                        .split(/([\u0900-\u097f]+|[\u0c00-\u0c7f]+)/u)
                        .filter(Boolean)
                        .map((text) => ({ ...t, text })),
                    )
                    .map((t, k) => (
                      <Text
                        key={k}
                        style={{
                          fontFamily: /[\u0900-\u097f]/.test(t.text)
                            ? "NotoSansDevanagari"
                            : /[\u0c00-\u0c7f]/.test(t.text)
                              ? "NotoSansTelugu"
                              : t.code
                                ? ["Courier", ...families]
                                : families,
                          fontWeight: t.bold ? 700 : 400,
                          fontStyle: t.italics ? "italic" : "normal",
                          textDecoration: t.strike
                            ? "line-through"
                            : t.underline
                              ? "underline"
                              : "none",
                        }}
                      >
                        {t.text}
                      </Text>
                    ))
                : " "}
            </Text>
          ))}
          <Text
            fixed
            style={{ position: "absolute", bottom: 24, right: 54 }}
            render={({ pageNumber, totalPages }) =>
              pageNumber + " / " + totalPages
            }
          />
        </Page>
      </Document>,
    );
  return Word.Packer.toBuffer(
    new Word.Document({
      sections: [
        {
          children: [
            new Word.Paragraph({
              text: title,
              heading: Word.HeadingLevel.TITLE,
            }),
            ...rows.map(
              (row) =>
                new Word.Paragraph({
                  children: row.map(
                    (t) =>
                      new Word.TextRun({
                        ...t,
                        font: t.code ? "Courier New" : undefined,
                        underline: t.underline ? {} : undefined,
                      }),
                  ),
                }),
            ),
          ],
        },
      ],
    }),
  );
}
