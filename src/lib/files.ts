async function recognize(image: File | HTMLCanvasElement, language: string) {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker(language, 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: location.origin + "/ocr/core.js",
    langPath: location.origin + "/ocr",
    workerBlobURL: false,
  });
  try {
    return (await worker.recognize(image)).data.text;
  } finally {
    await worker.terminate();
  }
}
export async function read(file: File, language = "eng") {
  if (file.size > 8 * 1024 ** 2) throw Error("Maximum file size is 8 MB");
  let text = "";
  if (file.type === "text/plain") text = await file.text();
  else if (file.type === "application/pdf") {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const task = pdf.getDocument({ data: await file.arrayBuffer() });
    const doc = await task.promise;
    try {
      if (doc.numPages > 50)
        throw Error(
          "PDF exceeds 50 pages. Split it before importing. No text was imported.",
        );
      for (let i = 1; i <= doc.numPages; i++) {
        const line = (await (await doc.getPage(i)).getTextContent()).items
          .map((x) => ("str" in x ? x.str : ""))
          .join(" ")
          .trim();
        if (line) text += "Page " + i + "\n" + line + "\n";
        else {
          const page = await doc.getPage(i),
            viewport = page.getViewport({ scale: 1.5 });
          if (viewport.width * viewport.height > 12000000)
            throw Error("Page too large for OCR. Resize this PDF first.");
          const canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvas, viewport }).promise;
          const result = await recognize(canvas, language);
          if (!result.trim())
            throw Error(
              "Page " +
                i +
                " unreadable. Try another OCR language or paste text.",
            );
          text += "Page " + i + " (OCR)\n" + result + "\n";
        }
      }
    } finally {
      await task.destroy();
    }
  } else if (file.name.endsWith(".docx"))
    text = (
      await (
        await import("mammoth")
      ).extractRawText({ arrayBuffer: await file.arrayBuffer() })
    ).value;
  else if (/^image\/(png|jpeg)$/.test(file.type))
    text = await recognize(file, language);
  else if (file.type.startsWith("audio/")) {
    const res = await fetch("/api/transcribe", {
      signal: AbortSignal.timeout(65000),
      method: "POST",
      body: file,
    });
    if (!res.ok)
      throw Error(
        "Transcription failed. Check sign-in and worker settings, or paste the transcript.",
      );
    text = (await res.json()).text;
  }
  if (!text.trim()) throw Error("No readable text. Try OCR or paste text.");
  if (text.length > 30000)
    throw Error("Split this document into sections under 30,000 characters");
  return text;
}
