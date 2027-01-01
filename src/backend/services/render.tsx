import { Document, Page, Text, renderToBuffer } from "@react-pdf/renderer";
import * as Word from "docx";
import { Content, plainContent } from "@/shared/content";

function pdfFontFamily(bold: boolean, italics: boolean, code: boolean) {
  if (code) return bold ? "Courier-Bold" : italics ? "Courier-Oblique" : "Courier";
  if (bold && italics) return "Helvetica-BoldOblique";
  if (bold) return "Helvetica-Bold";
  if (italics) return "Helvetica-Oblique";
  return "Helvetica";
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
            padding: 54,
            color: "#08122F",
            fontSize: 11,
            lineHeight: 1.55,
          }}
        >
          <Text fixed style={{ color: "#8F6435", marginBottom: 24 }}>
            {title}
          </Text>
          {rows.map((line, i) => (
            <Text key={i} style={{ fontSize: i ? 11 : 18, marginBottom: 6 }}>
              {line.length
                ? line.map((run, k) => (
                    <Text
                      key={k}
                      style={{
                        fontFamily: pdfFontFamily(run.bold, run.italics, run.code),
                        textDecoration: run.strike
                          ? "line-through"
                          : run.underline
                            ? "underline"
                            : "none",
                      }}
                    >
                      {run.text.replaceAll("₹", "INR ")}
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
                    (run) =>
                      new Word.TextRun({
                        text: run.text,
                        bold: run.bold,
                        italics: run.italics,
                        strike: run.strike,
                        font: run.code ? "Courier New" : undefined,
                        underline: run.underline ? {} : undefined,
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
