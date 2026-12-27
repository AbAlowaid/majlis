import { createRemoteJWKSet, jwtVerify } from "jose";
const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
export async function verifyGoogle(
  credential: string,
  client: string,
  nonce: string,
) {
  const { payload } = await jwtVerify(credential, keys, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: client,
    algorithms: ["RS256"],
    requiredClaims: ["exp", "iat", "sub"],
    maxTokenAge: "10m",
  });
  if (
    !payload.sub ||
    payload.nonce !== nonce ||
    !nonce ||
    payload.email_verified !== true
  )
    throw Error("Invalid login");
  return payload.sub;
}
