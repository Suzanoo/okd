export const MAX_XML_BYTES = 4_000_000;
export const MAX_OUTPUT_BYTES = 4_000_000;

export async function boundedBody(body: ReadableStream<Uint8Array> | null, max: number): Promise<Uint8Array> {
  if (!body) throw new Error("Empty body");
  const reader = body.getReader(), chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) { await reader.cancel(); throw new Error("Size limit exceeded"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const result = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; }
  return result;
}
export function engineUrl(operation: string) {
  const url = new URL(process.env.OKD_ENGINE_URL ?? "");
  const loopback = ["localhost", "127.0.0.1"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && loopback && process.env.NODE_ENV !== "production")) || url.username || url.password || url.search || url.hash) throw new Error("Invalid engine URL");
  return new URL(operation, url.href.endsWith("/") ? url : url.href + "/");
}
