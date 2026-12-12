export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;

export type AvatarType = { contentType: "image/jpeg" | "image/png" | "image/webp"; extension: "jpg" | "png" | "webp" };

/** Decides the image type from the first bytes, so a renamed file or a spoofed MIME type is rejected. */
export function sniffAvatarType(bytes: Uint8Array): AvatarType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { contentType: "image/jpeg", extension: "jpg" };
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (bytes.length >= 8 && png.every((value, index) => bytes[index] === value)) {
    return { contentType: "image/png", extension: "png" };
  }
  const ascii = (start: number, text: string) =>
    bytes.length >= start + text.length && [...text].every((char, index) => bytes[start + index] === char.charCodeAt(0));
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) {
    return { contentType: "image/webp", extension: "webp" };
  }
  return null;
}

export type AvatarCheck = { ok: true; type: AvatarType } | { ok: false; error: "falta" | "peso" | "tipo" };

export function checkAvatar(size: number, head: Uint8Array): AvatarCheck {
  if (size === 0) return { ok: false, error: "falta" };
  if (size > AVATAR_MAX_BYTES) return { ok: false, error: "peso" };
  const type = sniffAvatarType(head);
  return type ? { ok: true, type } : { ok: false, error: "tipo" };
}

/** Only stored pathnames of this exact shape are ever read back from the private store. */
export function isAvatarPathname(value: unknown, userId: string): value is string {
  return (
    typeof value === "string" &&
    value.startsWith(`avatars/${userId}-`) &&
    /^avatars\/[0-9a-f-]{36}-[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(value)
  );
}
