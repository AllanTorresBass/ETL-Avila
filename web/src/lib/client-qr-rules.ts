/** How long a QR sign-in code works after staff generate it. */
export const QR_LOGIN_TTL_MINUTES = 15;

/** 32 random bytes as base64url are always 43 characters. */
const QR_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function isQrToken(value: string): boolean {
  return QR_TOKEN_PATTERN.test(value);
}

/** The path a QR code opens. The token is a credential, so it only ever travels in this path. */
export function qrLoginPath(token: string): string {
  return `/portal/acceso/${token}`;
}

/** First given name only, so the confirmation screen greets the person without exposing more. */
export function greetingName(fullName: string | null | undefined): string {
  const first = (fullName ?? "").trim().split(/\s+/)[0] ?? "";
  if (!first) return "";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}
