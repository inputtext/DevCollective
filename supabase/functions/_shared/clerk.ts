import { createRemoteJWKSet, jwtVerify } from "https://esm.sh/jose@6";

const issuer = (Deno.env.get("CLERK_ISSUER_URL") || "").replace(/\/$/, "");
const parties = (Deno.env.get("CLERK_AUTHORIZED_PARTIES") || Deno.env.get("EVENTS_CLERK_AUTHORIZED_PARTIES") || "").split(",").map(v => v.trim()).filter(Boolean);
const issuerUrl = issuer ? new URL(issuer) : null;
const jwks = issuerUrl?.protocol === "https:" && !issuerUrl.username && !issuerUrl.password
  ? createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`)) : null;

export async function getClerkUserId(req: Request): Promise<string> {
  const header = req.headers.get("authorization") || "";
  if (!/^Bearer [^\s]+$/i.test(header)) throw new Error("Not authenticated.");
  if (!jwks || !parties.length) throw new Error("Authentication is not configured.");
  try {
    const { payload } = await jwtVerify(header.slice(7), jwks, {
      issuer, algorithms: ["RS256"], requiredClaims: ["sub", "exp", "iat", "azp"],
    });
    if (typeof payload.sub !== "string" || !payload.sub || typeof payload.azp !== "string" || !parties.includes(payload.azp)) throw new Error();
    return payload.sub;
  } catch {
    throw new Error("Invalid authentication token.");
  }
}
