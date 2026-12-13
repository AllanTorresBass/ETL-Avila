export const MEDICO_LOGIN_PATTERN = /^[a-z0-9]{4,40}$/;
export const MEDICO_PASSWORD_MIN = 8;
export const MEDICO_PASSWORD_MAX = 100;
export const MEDICO_LOGIN_MAX = 40;

/** Shared initial password from env. Null when unset or out of range (fail closed). */
export function medicoDefaultPassword(): string | null {
  const value = process.env.MEDICO_DEFAULT_PASSWORD?.trim() ?? "";
  if (value.length < MEDICO_PASSWORD_MIN || value.length > MEDICO_PASSWORD_MAX) return null;
  return value;
}

/** Letters and digits only from a doctor name, lowercased and deaccented. */
export function foldMedicoLoginSource(nameFolded: string | null | undefined, fullName: string | null | undefined): string {
  const source = (nameFolded || fullName || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return source;
}

/**
 * Suggested login base: `dr` + folded name, clamped to 40.
 * Empty when the name cannot yield a valid 4–40 character login.
 */
export function suggestMedicoLoginBase(nameFolded: string | null | undefined, fullName: string | null | undefined): string {
  const folded = foldMedicoLoginSource(nameFolded, fullName);
  if (!folded) return "";
  const withPrefix = folded.startsWith("dr") ? folded : `dr${folded}`;
  const base = withPrefix.slice(0, MEDICO_LOGIN_MAX);
  return MEDICO_LOGIN_PATTERN.test(base) ? base : "";
}

export function isValidMedicoLogin(login: string): boolean {
  return MEDICO_LOGIN_PATTERN.test(login);
}

/** Next candidate when `base` is taken: base, base2, base3… (room left for the suffix). */
export function medicoLoginCandidate(base: string, attempt: number): string {
  if (attempt <= 1) return base.slice(0, MEDICO_LOGIN_MAX);
  const suffix = String(attempt);
  const head = base.slice(0, Math.max(1, MEDICO_LOGIN_MAX - suffix.length));
  return `${head}${suffix}`;
}

export type MedicoPasswordIssue = "short" | "long" | "same_as_login" | "same_as_default" | "mismatch";

export const MEDICO_PASSWORD_MESSAGES: Record<MedicoPasswordIssue, string> = {
  short: `La contraseña debe tener al menos ${MEDICO_PASSWORD_MIN} caracteres.`,
  long: `La contraseña no puede pasar de ${MEDICO_PASSWORD_MAX} caracteres.`,
  same_as_login: "La contraseña no puede ser igual a tu usuario. Elige una distinta.",
  same_as_default: "Elige una contraseña distinta a la temporal que te enviaron.",
  mismatch: "Las dos contraseñas no coinciden.",
};

export function medicoPasswordIssue(
  password: string,
  confirm: string,
  login: string,
  defaultPassword: string | null,
): MedicoPasswordIssue | null {
  if (password.length < MEDICO_PASSWORD_MIN) return "short";
  if (password.length > MEDICO_PASSWORD_MAX) return "long";
  if (password === login) return "same_as_login";
  if (defaultPassword && password === defaultPassword) return "same_as_default";
  if (password !== confirm) return "mismatch";
  return null;
}
