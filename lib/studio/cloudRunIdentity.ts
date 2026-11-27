/** Cloud Run IAM identity for Vercel functions. No service account JSON keys. */
import { getVercelOidcToken } from "@vercel/oidc";

const TOKEN_EXCHANGE_URL = "https://sts.googleapis.com/v1/token";

function readSetting(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

async function jsonToken(response: Response, property: string): Promise<string> {
  if (!response.ok) throw new Error(`Google identity exchange returned HTTP ${response.status}`);
  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || !(property in body)) throw new Error("Google identity response missing token");
  const token = (body as Record<string, unknown>)[property];
  if (typeof token !== "string" || !token) throw new Error("Google identity response invalid token");
  return token;
}

/** Returns a Google-signed ID token for X-Serverless-Authorization, scoped to the Cloud Run service URL. */
export async function cloudRunIdToken(serviceBaseUrl: string): Promise<string> {
  const audience = readSetting("OKD_GCP_WORKLOAD_IDENTITY_PROVIDER");
  const caller = readSetting("OKD_GCP_INVOKER_SERVICE_ACCOUNT");
  if (!/^\/\/iam\.googleapis\.com\/projects\/\d+\/locations\/global\/workloadIdentityPools\/[a-z][a-z0-9-]*\/providers\/[a-z][a-z0-9-]*$/.test(audience)) {
    throw new Error("Invalid workload identity provider");
  }
  if (!/^[a-z][a-z0-9-]*@[a-z][a-z0-9-]*\.iam\.gserviceaccount\.com$/.test(caller)) {
    throw new Error("Invalid invoker service account");
  }
  const base = new URL(serviceBaseUrl);
  if (base.protocol !== "https:" || !base.hostname.endsWith(".run.app") || base.pathname !== "/" || base.search || base.hash || base.username || base.password) {
    throw new Error("Invalid Cloud Run audience URL");
  }
  // The Vercel runtime supplies this signed token; never accept one from a browser header.
  const oidc = await getVercelOidcToken();
  const exchange = await fetch(TOKEN_EXCHANGE_URL, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(15_000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      audience,
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      requested_token_type: "urn:ietf:params:oauth:token-type:access_token",
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      subject_token: oidc,
      scope: "https://www.googleapis.com/auth/cloud-platform",
    }),
  });
  const federatedAccessToken = await jsonToken(exchange, "access_token");
  const issue = await fetch(`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${encodeURIComponent(caller)}:generateIdToken`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(15_000),
    headers: { "Authorization": `Bearer ${federatedAccessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ audience: base.origin, includeEmail: true }),
  });
  return jsonToken(issue, "token");
}
