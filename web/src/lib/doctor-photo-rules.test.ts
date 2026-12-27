import assert from "node:assert/strict";
import test from "node:test";
import { canAccessPath } from "./access.ts";
import {
  DOCTOR_PHOTO_MAX_BYTES,
  checkDoctorPhoto,
  doctorPhotoPathname,
  doctorPhotoUrl,
  isDoctorPhotoFile,
} from "./doctor-photo-rules.ts";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const FILE = "123e4567-e89b-12d3-a456-426614174000.jpg";

test("checkDoctorPhoto rejects empty, oversized and non-image files", () => {
  assert.deepEqual(checkDoctorPhoto(0, PNG), { ok: false, error: "falta" });
  assert.deepEqual(checkDoctorPhoto(DOCTOR_PHOTO_MAX_BYTES + 1, PNG), { ok: false, error: "peso" });
  assert.deepEqual(checkDoctorPhoto(100, Uint8Array.from([60, 115, 118, 103])), { ok: false, error: "tipo" });
  const ok = checkDoctorPhoto(100, PNG);
  assert.equal(ok.ok && ok.type.extension, "png");
});

test("only upload-shaped file names are served to visitors", () => {
  assert.equal(isDoctorPhotoFile(FILE), true);
  assert.equal(isDoctorPhotoFile("../avatars/123e4567-e89b-12d3-a456-426614174000.jpg"), false);
  assert.equal(isDoctorPhotoFile("123e4567-e89b-12d3-a456-426614174000.svg"), false);
  assert.equal(isDoctorPhotoFile("photo.jpg"), false);
  assert.equal(isDoctorPhotoFile(undefined), false);
});

test("the stored URL maps back to the private pathname", () => {
  assert.equal(doctorPhotoUrl(FILE), `/api/public/medico-foto/${FILE}`);
  assert.equal(doctorPhotoPathname(FILE), `public-site/doctors/${FILE}`);
});

test("photo upload is gated by contenido.manage", () => {
  assert.equal(canAccessPath(["contenido.manage"], "/api/contenido/foto"), true);
  assert.equal(canAccessPath(["medicos.read"], "/api/contenido/foto"), false);
});
