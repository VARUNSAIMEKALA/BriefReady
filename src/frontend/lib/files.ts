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
export function audioContentType(file: Pick<File, "type" | "name">) {
  const mime = (file.type || "").toLowerCase().split(";")[0].trim();
  if (mime === "audio/mp3") return "audio/mpeg";
  if (mime === "audio/x-m4a") return "audio/mp4";
  if (/^audio\/(ogg|mpeg|wav|x-wav|webm|mp4)$/.test(mime)) return mime;
  const ext = file.name.toLowerCase().split(".").pop() || "";
  return (
    (
      {
        ogg: "audio/ogg",
        mp3: "audio/mpeg",
        wav: "audio/wav",
        webm: "audio/webm",
        m4a: "audio/mp4",
      } as Record<string, string>
    )[ext] || ""
  );
}
export async function read(file: File, language = "eng") {
  if (file.size > 8 * 1024 ** 2) throw Error("Maximum file size is 8 MB");
  let text = "";
  const isPdf =
    file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  const isImage =
    /^image\/(png|jpeg)$/.test(file.type) ||
    (!file.type && /\.(png|jpe?g)$/i.test(file.name));
  const isAudio =
    file.type.startsWith("audio/") ||
    /\.(wav|mp3|ogg|webm|m4a)$/i.test(file.name);
  if (file.type === "text/plain" || /\.txt$/i.test(file.name))
    text = await file.text();
  else if (isPdf) {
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
        const page = await doc.getPage(i);
        const line = (await page.getTextContent()).items
          .map((x) => ("str" in x ? x.str : ""))
          .join(" ")
          .trim();
        if (line) text += "Page " + i + "\n" + line + "\n";
        else {
          const viewport = page.getViewport({ scale: 1.5 });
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
  } else if (/\.docx$/i.test(file.name))
    text = (
      await (
        await import("mammoth")
      ).extractRawText({ arrayBuffer: await file.arrayBuffer() })
    ).value;
  else if (isImage) text = await recognize(file, language);
  else if (isAudio) {
    const contentType = audioContentType(file);
    if (!contentType)
      throw Error("Unsupported audio format. Use WAV, MP3, OGG, WebM or M4A.");
    const { auth } = await import("./client");
    const session = (await auth?.auth.getSession())?.data.session;
    if (!session || sessionStorage.getItem("mode") === "demo")
      throw Error("Sign in to transcribe audio");
    const res = await fetch("/api/transcribe", {
      headers: {
        Authorization: "Bearer " + session.access_token,
        "Content-Type": contentType,
      },
      method: "POST",
      body: file,
      signal: AbortSignal.timeout(65000),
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
