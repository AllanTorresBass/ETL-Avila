export const LOGIN_PATTERN = /^[a-z0-9]{4,20}$/;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 100;

/** Keeps letters and digits only, so "V-12.345.678" and "v12345678" are the same login. */
export function normalizeLogin(raw: string): string {
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 40);
}

export function isValidLogin(login: string): boolean {
  return LOGIN_PATTERN.test(login);
}

/** A cédula stored as digits only. The plastic card prints a V in front of these. */
const CEDULA_DIGITS = /^\d{6,9}$/;
const V_CEDULA = /^v\d{6,9}$/;

/**
 * The same cédula with and without the V the card prints.
 * The corpus stores digits only (`12345678`); the portal login is `v12345678`.
 */
export function loginAliases(login: string): string[] {
  if (!login) return [];
  if (CEDULA_DIGITS.test(login)) {
    const withV = `v${login}`;
    return isValidLogin(withV) ? [login, withV] : [login];
  }
  if (V_CEDULA.test(login)) return [login, login.slice(1)];
  return [login];
}

/** OCR sometimes stores a year-like number as a cédula. Those must not open a portal. */
const DATE_SHAPED_CEDULA = /^20[2-3]\d{5}$/;

/**
 * Digits of a cédula that may open a portal account, or null.
 * A passport, an E prefix, and a date-shaped number are rejected.
 */
export function portalCedulaDigits(login: string): string | null {
  const normalized = canonicalLogin(normalizeLogin(login));
  const digits = V_CEDULA.test(normalized) ? normalized.slice(1) : normalized;
  if (!CEDULA_DIGITS.test(digits) || DATE_SHAPED_CEDULA.test(digits)) return null;
  return digits;
}

/**
 * True when this password is still the initial cédula.
 * A password the client already chose is never treated as the initial one.
 */
export function passwordIsInitialCedula(password: string, login: string, passwordChanged = false): boolean {
  if (passwordChanged) return false;
  const digits = portalCedulaDigits(login);
  if (!digits) return false;
  const accepted = new Set(loginAliases(`v${digits}`));
  return passwordAttempts(password, false).some((attempt) => accepted.has(attempt) || accepted.has(normalizeLogin(attempt)));
}

/** Portal form of a cédula: the V from the card plus the stored digits. */
export function canonicalLogin(login: string): string {
  if (CEDULA_DIGITS.test(login)) {
    const withV = `v${login}`;
    if (isValidLogin(withV)) return withV;
  }
  return login;
}

/**
 * Suggests the portal login when it fits the rules.
 * A cédula stored as digits becomes `v` plus those digits. A passport stays as stored.
 */
export function suggestLogin(identityNumber: string | null | undefined, identityType?: string | null): string {
  const normalized = normalizeLogin(identityNumber ?? "");
  if (!normalized) return "";
  const login = identityType === "cedula" ? canonicalLogin(normalized) : normalized;
  return isValidLogin(login) ? login : "";
}

function sameDocument(left: string, right: string): boolean {
  const forms = new Set(loginAliases(left));
  return loginAliases(right).some((alias) => forms.has(alias));
}

/**
 * Until the client picks their own password, the initial one is their cédula, so it is accepted
 * with or without the V and however it was typed ("V-12.345.678", "v12345678", and "12345678").
 * A chosen password is compared exactly.
 */
export function passwordAttempts(password: string, passwordChanged: boolean): string[] {
  if (passwordChanged) return [password];
  const normalized = normalizeLogin(password);
  if (!normalized) return [password];
  const attempts = [password];
  for (const alias of loginAliases(normalized)) {
    if (!attempts.includes(alias)) attempts.push(alias);
  }
  return attempts;
}

export type PasswordIssue = "short" | "long" | "same_as_login" | "mismatch";

export const PASSWORD_MESSAGES: Record<PasswordIssue, string> = {
  short: `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres.`,
  long: `La contraseña no puede pasar de ${PASSWORD_MAX} caracteres.`,
  same_as_login: "La contraseña no puede ser igual a tu cédula. Elige una distinta.",
  mismatch: "Las dos contraseñas no coinciden.",
};

export function passwordIssue(password: string, confirm: string, login: string): PasswordIssue | null {
  if (password.length < PASSWORD_MIN) return "short";
  if (password.length > PASSWORD_MAX) return "long";
  if (sameDocument(normalizeLogin(password), login)) return "same_as_login";
  if (password !== confirm) return "mismatch";
  return null;
}
