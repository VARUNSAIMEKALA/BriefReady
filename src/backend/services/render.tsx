import { Document, Page, Text, renderToBuffer } from "@react-pdf/renderer";
import * as Word from "docx";

export async function render(text: string, label: string, format: string) {
  const title = "BriefReady   /   " + label;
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
          {text
            .replaceAll("₹", "INR ")
            .split("\n")
            .map((line, i) => (
              <Text key={i} style={{ fontSize: i ? 11 : 22, marginBottom: 6 }}>
                {line}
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
            ...text
              .split("\n")
              .map((line) => new Word.Paragraph({ text: line })),
          ],
        },
      ],
    }),
  );
}
