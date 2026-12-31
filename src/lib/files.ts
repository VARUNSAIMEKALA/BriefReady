import { audioFormat } from "./bytes";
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
  if (!file.size) throw Error("Empty file");
  let text = "";
  const ext = file.name.toLowerCase().split(".").pop() || "";
  const mime = file.type.toLowerCase().split(";")[0].trim();
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const magic = (...sig: number[]) => sig.every((n, i) => header[i] === n);
  const isImage = /^(png|jpg|jpeg)$/.test(ext),
    isPdf = ext === "pdf",
    isAudio = /^(mp3|wav|webm|ogg|m4a)$/.test(ext);
  const matches = (...types: string[]) =>
    !mime || mime === "application/octet-stream" || types.includes(mime);
  if (!(
    (ext === "txt" && matches("text/plain")) ||
    (isPdf && matches("application/pdf") && magic(37, 80, 68, 70, 45)) ||
    (ext === "docx" &&
      matches(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/zip",
      ) &&
      magic(80, 75, 3, 4)) ||
    (ext === "png" &&
      matches("image/png") &&
      magic(137, 80, 78, 71, 13, 10, 26, 10)) ||
    (/^jpe?g$/.test(ext) && matches("image/jpeg") && magic(255, 216, 255)) ||
    (isAudio &&
      matches(
        "audio/" + ext,
        audioContentType({ name: file.name, type: "" }),
        "audio/x-" + ext,
      ) &&
      audioFormat(header) ===
        audioContentType({ name: file.name, type: "" }).split("/")[1])
  ))
    throw Error("Unsupported file or mismatched content");
  if (ext === "txt") {
    text = new TextDecoder("utf-8", { fatal: true }).decode(
      await file.arrayBuffer(),
    );
    if (text.includes("\0")) throw Error("Use a UTF-8 text file");
  } else if (isPdf) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const task = pdf.getDocument({ data: await file.arrayBuffer() });
    try {
      const doc = await task.promise;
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
  } else if (ext === "docx") {
    const data = await file.arrayBuffer();
    const zip = await (await import("jszip")).default.loadAsync(data);
    const entries = Object.values(zip.files);
    if (entries.length > 1000 || !zip.file("word/document.xml"))
      throw Error("Unsupported Word document");
    let total = 0;
    for (const entry of entries) {
      if (entry.dir) continue;
      const size = (entry as unknown as { _data: { uncompressedSize: number } })
        ._data.uncompressedSize;
      if (!Number.isSafeInteger(size) || size < 0 || (total += size) > 32000000)
        throw Error("Word document exceeds the expanded size limit");
    }
    text = (
      await (
        await import("mammoth/mammoth.browser.js")
      ).default.extractRawText({ arrayBuffer: data })
    ).value;
  } else if (isImage) {
    const image = new Image(),
      url = URL.createObjectURL(file);
    try {
      image.src = url;
      await image.decode();
      if (image.naturalHeight * image.naturalWidth > 12000000)
        throw Error("Image too large for OCR");
      text = await recognize(file, language);
    } finally {
      URL.revokeObjectURL(url);
    }
  } else if (isAudio) {
    const contentType = audioContentType(file);
    if (!contentType)
      throw Error("Unsupported audio format. Use WAV, MP3, OGG, WebM or M4A.");
    const res = await fetch("/api/transcribe", {
      signal: AbortSignal.timeout(65000),
      method: "POST",
      headers: { "Content-Type": contentType },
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
