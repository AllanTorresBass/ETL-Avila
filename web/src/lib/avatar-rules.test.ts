import assert from "node:assert/strict";
import test from "node:test";
import { canAccessPath } from "./access.ts";
import { AVATAR_MAX_BYTES, checkAvatar, isAvatarPathname, sniffAvatarType } from "./avatar-rules.ts";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const JPG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const WEBP = Uint8Array.from([..."RIFF"].map((c) => c.charCodeAt(0)).concat([1, 2, 3, 4], [..."WEBP"].map((c) => c.charCodeAt(0))));
const ID = "123e4567-e89b-12d3-a456-426614174000";

test("sniffAvatarType reads the real format from the bytes", () => {
  assert.equal(sniffAvatarType(PNG)?.extension, "png");
  assert.equal(sniffAvatarType(JPG)?.extension, "jpg");
  assert.equal(sniffAvatarType(WEBP)?.extension, "webp");
  assert.equal(sniffAvatarType(Uint8Array.from([..."<svg xmlns"].map((c) => c.charCodeAt(0)))), null);
  assert.equal(sniffAvatarType(new Uint8Array()), null);
});

test("checkAvatar rejects empty, oversized and non-image files", () => {
  assert.deepEqual(checkAvatar(0, PNG), { ok: false, error: "falta" });
  assert.deepEqual(checkAvatar(AVATAR_MAX_BYTES + 1, PNG), { ok: false, error: "peso" });
  assert.deepEqual(checkAvatar(100, Uint8Array.from([1, 2, 3])), { ok: false, error: "tipo" });
  assert.equal(checkAvatar(AVATAR_MAX_BYTES, PNG).ok, true);
});

test("isAvatarPathname only accepts the owner's own avatar files", () => {
  assert.equal(isAvatarPathname(`avatars/${ID}-AbC123.png`, ID), true);
  assert.equal(isAvatarPathname(`avatars/${ID}-AbC123.png`, "223e4567-e89b-12d3-a456-426614174000"), false);
  assert.equal(isAvatarPathname(`avatars/${ID}-../x.png`, ID), false);
  assert.equal(isAvatarPathname(`documents/${ID}-a.png`, ID), false);
  assert.equal(isAvatarPathname(null, ID), false);
});

test("any signed-in account can load avatars, regardless of permissions", () => {
  assert.equal(canAccessPath([], `/api/avatar/${ID}`), true);
});
