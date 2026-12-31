export async function read(file: File) {
  if (file.size > 8 * 1024 ** 2) throw Error("Maximum file size is 8 MB");
  let text = "";
  if (file.type === "text/plain" || /\.txt$/i.test(file.name))
    text = await file.text();
  else if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const task = pdf.getDocument({ data: await file.arrayBuffer() });
    const doc = await task.promise;
    try {
      for (let i = 1; i <= Math.min(doc.numPages, 50); i++) {
        const line = (await (await doc.getPage(i)).getTextContent()).items
          .map((x) => ("str" in x ? x.str : ""))
          .join(" ")
          .trim();
        if (line) text += "Page " + i + "\n" + line + "\n";
      }
    } finally {
      await task.destroy();
    }
  } else if (/\.docx$/i.test(file.name))
    text = (
      await (
        await import("mammoth")
      ).extractRawText({ arrayBuffer: await file.arrayBuffer() })
    ).value;
  else if (/^image\/(png|jpeg)$/.test(file.type))
    text = (await (await import("tesseract.js")).recognize(file, "eng")).data
      .text;
  else if (file.type.startsWith("audio/")) {
    const { auth } = await import("./client");
    const session = (await auth?.auth.getSession())?.data.session;
    if (!session || sessionStorage.getItem("mode") === "demo")
      throw Error("Sign in to transcribe audio");
    const res = await fetch("/api/transcribe", {
      headers: {
        Authorization: "Bearer " + session.access_token,
        "Content-Type": file.type,
      },
      method: "POST",
      body: file,
    });
    if (!res.ok)
      throw Error("Transcription unavailable. Paste your transcript instead.");
    text = (await res.json()).text;
  }
  if (!text.trim()) throw Error("No readable text. Try OCR or paste text.");
  if (text.length > 30000)
    throw Error("Split this document into sections under 30,000 characters");
  return text;
}
