export const NAME_MAX = 80;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

/** Trims and collapses spaces. An empty name clears it; too long is rejected. */
export function cleanName(value: string): { name: string | null } | { error: "largo" } {
  const name = value.replace(/\s+/g, " ").trim();
  if (name.length > NAME_MAX) return { error: "largo" };
  return { name: name || null };
}

export type PasswordError = "faltan" | "corta" | "larga" | "distinta" | "igual";

export function checkNewPassword(input: { current: string; next: string; confirm: string }): PasswordError | null {
  if (!input.current || !input.next || !input.confirm) return "faltan";
  if (input.next.length < PASSWORD_MIN) return "corta";
  if (input.next.length > PASSWORD_MAX) return "larga";
  if (input.next !== input.confirm) return "distinta";
  if (input.next === input.current) return "igual";
  return null;
}

export type PasswordStrength = { score: 0 | 1 | 2 | 3; label: string };

/** A rough guide for the form, not a gate: length and variety only. */
export function passwordStrength(value: string): PasswordStrength {
  if (value.length < PASSWORD_MIN) return { score: 0, label: "Muy corta" };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((rule) => rule.test(value)).length;
  if (value.length >= 14 && kinds >= 3) return { score: 3, label: "Fuerte" };
  if (value.length >= 10 && kinds >= 2) return { score: 2, label: "Buena" };
  return { score: 1, label: "Aceptable" };
}
