import { sniffAvatarType, type AvatarType } from "@/lib/avatar-rules";

export const DOCTOR_PHOTO_MAX_BYTES = 3 * 1024 * 1024;
export const DOCTOR_PHOTO_DIR = "public-site/doctors";
export const DOCTOR_PHOTO_URL_PREFIX = "/api/public/medico-foto/";

const FILE_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export type DoctorPhotoCheck =
  | { ok: true; type: AvatarType }
  | { ok: false; error: "falta" | "peso" | "tipo" };

/** The image type comes from the first bytes, so a renamed file or a spoofed MIME type is rejected. */
export function checkDoctorPhoto(size: number, head: Uint8Array): DoctorPhotoCheck {
  if (size === 0) return { ok: false, error: "falta" };
  if (size > DOCTOR_PHOTO_MAX_BYTES) return { ok: false, error: "peso" };
  const type = sniffAvatarType(head);
  return type ? { ok: true, type } : { ok: false, error: "tipo" };
}

/** Only files of this exact shape are ever read back from the private store and served to visitors. */
export function isDoctorPhotoFile(value: unknown): value is string {
  return typeof value === "string" && FILE_PATTERN.test(value);
}

export function doctorPhotoPathname(file: string): string {
  return `${DOCTOR_PHOTO_DIR}/${file}`;
}

export function doctorPhotoUrl(file: string): string {
  return `${DOCTOR_PHOTO_URL_PREFIX}${file}`;
}

export const DOCTOR_PHOTO_ERRORS: Record<string, string> = {
  falta: "Elige una imagen.",
  peso: "La imagen supera los 3 MB.",
  tipo: "Usa una imagen JPG, PNG o WebP.",
};
