import { JwtPayload } from '../models';

/**
 * Reads the payload (middle part) of a JWT: header.payload.signature.
 * The browser cannot check the signature (only the server has the secret),
 * so this is used only to read the user's role and the expiry time.
 */
export function decodeToken(token: string | null): JwtPayload | null {
  const part = token?.split('.')[1];
  if (!part) {
    return null;
  }
  try {
    // JWT uses base64url (- and _ instead of + and /); atob needs normal base64.
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export function isTokenExpired(payload: JwtPayload, now = Date.now()): boolean {
  return payload.exp * 1000 <= now;
}
