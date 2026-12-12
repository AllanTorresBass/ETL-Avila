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

/** Suggests the identity number as the login when it fits the rules. */
export function suggestLogin(identityNumber: string | null | undefined): string {
  const login = normalizeLogin(identityNumber ?? "");
  return isValidLogin(login) ? login : "";
}

/**
 * Until the client picks their own password, the initial one is their document number, so it is also
 * accepted however it was typed ("V-12.345.678" and "v12345678"). A chosen password is compared exactly.
 */
export function passwordAttempts(password: string, passwordChanged: boolean): string[] {
  const normalized = normalizeLogin(password);
  if (passwordChanged || !normalized || normalized === password) return [password];
  return [password, normalized];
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
  if (normalizeLogin(password) === login) return "same_as_login";
  if (password !== confirm) return "mismatch";
  return null;
}
