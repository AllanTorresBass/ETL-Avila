const FOLD_FROM = "ÁÀÄÂÉÈËÊÍÌÏÎÓÒÖÔÚÙÜÛÑÇáàäâéèëêíìïîóòöôúùüûñç";
const FOLD_TO = "AAAAEEEEIIIIOOOOUUUUNCaaaaeeeeiiiioooouuuunc";

/** Same fold as `avila.person.name_folded`, so a filter can use that column. */
export function foldPersonQuery(value: string): string {
  const stripped = value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let translated = "";
  for (const char of stripped) {
    const at = FOLD_FROM.indexOf(char);
    translated += at >= 0 ? FOLD_TO.charAt(at) : char;
  }
  return translated.toLowerCase().replace(/\s+/g, " ").trim();
}

export function likePiece(token: string): string {
  return token.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Appointment search and save use a ficha only when it has a usable name. */
export function hasUsablePersonName(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "";
}

export function personSearchPlan(name: string, cedula: string): {
  folded: string;
  tokens: [string, string, string, string];
  ci: string;
  useName: "0" | "1";
  useCi: "0" | "1";
  tooShort: boolean;
} {
  const folded = foldPersonQuery(name).slice(0, 120);
  const words = folded
    .split(" ")
    .map(likePiece)
    .filter((token) => token.length > 2)
    .slice(0, 4);
  const tokens: [string, string, string, string] = [
    words[0] ?? "",
    words[1] ?? "",
    words[2] ?? "",
    words[3] ?? "",
  ];
  const ci = cedula.replace(/\D/g, "").slice(0, 20);
  const useName = tokens[0] ? "1" : "0";
  const useCi = ci.length >= 3 ? "1" : "0";
  return {
    folded,
    ci,
    tokens,
    useName,
    useCi,
    tooShort: useName === "0" && useCi === "0" && (folded.length > 0 || ci.length > 0),
  };
}
