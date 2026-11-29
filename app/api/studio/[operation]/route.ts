import { studioAccess } from "@/lib/studio/access";
import { boundedBody, engineUrl, MAX_XML_BYTES, MAX_OUTPUT_BYTES } from "@/lib/studio/transport";
import { cloudRunIdToken } from "@/lib/studio/cloudRunIdentity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;
const headers = { "Cache-Control": "no-store" };
const fail = (status: number, error: string) => Response.json({ error }, { status, headers });

export async function POST(request: Request, context: { params: Promise<{ operation: string }> }) {
  const access = await studioAccess();
  if (access !== 200) return fail(access, access === 401 ? "Sign in to the Closed Beta again." : access === 403 ? "This account does not have Closed Beta access." : "Studio is unavailable.");
  if (request.headers.get("origin") !== new URL(request.url).origin) return fail(403, "Same-origin request required.");
  const { operation } = await context.params;
  if (!["preview", "create"].includes(operation)) return fail(404, "Unknown operation.");
  const length = Number(request.headers.get("content-length"));
  if (length > MAX_XML_BYTES) return fail(413, "XML exceeds the 4 MB upload limit. Use Desktop for larger exports.");
  const options = request.headers.get("x-studio-options") ?? "{}";
  try { if (options.length > 4096 || !JSON.parse(options) || Array.isArray(JSON.parse(options))) throw new Error(); }
  catch { return fail(400, "Invalid Create options."); }
  const secret = process.env.OKD_ENGINE_SECRET ?? "";
  let url: URL;
  try { url = engineUrl(operation); if (secret.length < 32) throw new Error(); }
  catch { return fail(503, "Studio service is not configured."); }
  let body: Uint8Array;
  try { body = await boundedBody(request.body, MAX_XML_BYTES); }
  catch { return fail(413, "XML upload is invalid or exceeds the 4 MB limit."); }
  if (!body.length) return fail(400, "Choose a non-empty XML export.");
  // Identity acquisition is separate from the engine request and fails closed.
  const localEngine =
    process.env.NODE_ENV === "development" &&
    url.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(url.hostname);

  let googleIdToken: string | undefined;

  if (!localEngine) {
    try { googleIdToken = await cloudRunIdToken(url.origin); }
    catch { return fail(503, "Private Studio identity is not configured or available."); }
  }
  try {
    const response = await fetch(url, { method: "POST", headers: {
      ...(googleIdToken ? { "X-Serverless-Authorization": `Bearer ${googleIdToken}` } : {}),
      Authorization: `Bearer ${secret}`, "Content-Type": "application/xml", "X-Studio-Options": options,
    }, body: body as BodyInit, cache: "no-store", redirect: "error",
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(285_000)]) });
    if (!response.ok) {
      const raw = await boundedBody(response.body, 16_384);
      let message = "Studio could not complete this request. Please retry or use Desktop.";
      try { const data = JSON.parse(new TextDecoder().decode(raw)); if (typeof data.error === "string") message = data.error.slice(0, 2000); } catch {}
      return fail([400,401,403,413,422,503,504].includes(response.status) ? response.status : 502, message);
    }
    const result = await boundedBody(response.body, operation === "preview" ? 256_000 : MAX_OUTPUT_BYTES);
    return new Response(result as BodyInit, { headers: { ...headers,
      "Content-Type": operation === "preview" ? "application/json" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ...(operation === "create" ? { "Content-Disposition": 'attachment; filename="Progress_Workbook.xlsx"' } : {}),
    } });
  } catch { return fail(504, "Studio did not return a workbook within the supported limits. Please retry or use Desktop; no partial download was published."); }
}
