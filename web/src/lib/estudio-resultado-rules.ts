export const RESULTADO_MAX_BYTES = 10 * 1024 * 1024;

export type ResultadoFileType = {
  contentType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  extension: "jpg" | "png" | "webp" | "pdf";
};

function ascii(bytes: Uint8Array, start: number, text: string): boolean {
  return bytes.length >= start + text.length && [...text].every((char, index) => bytes[start + index] === char.charCodeAt(0));
}

/** Decides the file type from the first bytes, so a renamed file or a spoofed MIME type is rejected. */
export function sniffResultadoType(bytes: Uint8Array): ResultadoFileType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { contentType: "image/jpeg", extension: "jpg" };
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && png.every((value, index) => bytes[index] === value)) {
    return { contentType: "image/png", extension: "png" };
  }
  if (ascii(bytes, 0, "RIFF") && ascii(bytes, 8, "WEBP")) {
    return { contentType: "image/webp", extension: "webp" };
  }
  if (ascii(bytes, 0, "%PDF")) {
    return { contentType: "application/pdf", extension: "pdf" };
  }
  return null;
}

export type ResultadoCheck = { ok: true; type: ResultadoFileType } | { ok: false; error: "falta" | "peso" | "tipo" };

export function checkResultadoFile(size: number, head: Uint8Array): ResultadoCheck {
  if (size === 0) return { ok: false, error: "falta" };
  if (size > RESULTADO_MAX_BYTES) return { ok: false, error: "peso" };
  const type = sniffResultadoType(head);
  return type ? { ok: true, type } : { ok: false, error: "tipo" };
}

const PATHNAME =
  /^estudio-resultados\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[a-zA-Z0-9._-]+\.(jpg|png|webp|pdf)$/i;

export function isResultadoPathname(value: unknown, citaId: string): value is string {
  return typeof value === "string" && value.startsWith(`estudio-resultados/${citaId}/`) && PATHNAME.test(value);
}

export function resultadoUploadAllowed(status: string): boolean {
  return status === "confirmada" || status === "realizada";
}
