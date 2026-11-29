// Server only. Checks the ID token that "Sign in with Google" hands the browser.
import { createRemoteJWKSet, jwtVerify } from "jose";

export const googleClientId = process.env.GOOGLE_CLIENT_ID ?? "";

const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export async function googleUser(credential: unknown) {
  if (!googleClientId || typeof credential !== "string" || credential.length > 4096) return null;
  try {
    const { payload } = await jwtVerify(credential, keys, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: googleClientId,
      algorithms: ["RS256"],
      requiredClaims: ["sub", "email", "exp"],
    });
    if (payload.email_verified !== true) return null;
    return { id: String(payload.sub), email: String(payload.email), name: typeof payload.name === "string" ? payload.name : "" };
  } catch (error) {
    console.warn("Google sign-in rejected:", (error as Error).message);
    return null;
  }
}
