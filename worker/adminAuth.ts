import { createRemoteJWKSet, jwtVerify } from "jose";

const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
export async function googleAdmin(
  credential: string,
  client: string,
  nonce: string,
) {
  const { payload } = await jwtVerify(credential, googleKeys, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: client,
    algorithms: ["RS256"],
    requiredClaims: ["exp", "iat", "sub", "email", "nonce"],
    maxTokenAge: "10m",
  });
  if (
    !payload.sub ||
    !nonce ||
    payload.nonce !== nonce ||
    payload.email_verified !== true ||
    (payload.azp && payload.azp !== client)
  )
    throw Error("Invalid account");
  if (typeof payload.email !== "string") throw Error("Access denied");
  return payload.email.toLowerCase();
}
