export async function bounded(
  stream: ReadableStream<Uint8Array> | null,
  max: number,
) {
  const reader = stream?.getReader();
  if (!reader) throw new RangeError();
  let size = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw new RangeError();
    }
    chunks.push(value);
  }
  const data = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.length;
  }
  return data;
}
export function audioFormat(data: Uint8Array) {
  const sig = (start: number, n: number) =>
    String.fromCharCode(...data.subarray(start, start + n));
  if (data.length < 12) return "";
  if (sig(0, 4) === "OggS") return "ogg";
  if (sig(0, 4) === "RIFF" && sig(8, 4) === "WAVE") return "wav";
  if (sig(4, 4) === "ftyp") return "mp4";
  if (sig(0, 3) === "ID3" || (data[0] === 255 && (data[1] & 224) === 224))
    return "mpeg";
  if (data[0] === 26 && data[1] === 69 && data[2] === 223 && data[3] === 163)
    return "webm";
  return "";
}
