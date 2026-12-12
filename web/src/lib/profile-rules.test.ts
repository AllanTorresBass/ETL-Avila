import assert from "node:assert/strict";
import test from "node:test";
import { canAccessPath } from "./access.ts";
import { NAME_MAX, checkNewPassword, cleanName, isUuid, passwordStrength } from "./profile-rules.ts";

test("cleanName collapses spaces and clears an empty name", () => {
  assert.deepEqual(cleanName("  Ana   María  "), { name: "Ana María" });
  assert.deepEqual(cleanName("   "), { name: null });
  assert.deepEqual(cleanName("a".repeat(NAME_MAX + 1)), { error: "largo" });
  assert.deepEqual(cleanName("a".repeat(NAME_MAX)), { name: "a".repeat(NAME_MAX) });
});

test("checkNewPassword reports the first problem", () => {
  assert.equal(checkNewPassword({ current: "", next: "abcdefgh", confirm: "abcdefgh" }), "faltan");
  assert.equal(checkNewPassword({ current: "old-pass", next: "short", confirm: "short" }), "corta");
  assert.equal(checkNewPassword({ current: "old-pass", next: "x".repeat(201), confirm: "x".repeat(201) }), "larga");
  assert.equal(checkNewPassword({ current: "old-pass", next: "new-pass-1", confirm: "new-pass-2" }), "distinta");
  assert.equal(checkNewPassword({ current: "same-pass", next: "same-pass", confirm: "same-pass" }), "igual");
  assert.equal(checkNewPassword({ current: "old-pass", next: "new-pass-1", confirm: "new-pass-1" }), null);
});

test("passwordStrength rewards length and variety", () => {
  assert.equal(passwordStrength("abc").score, 0);
  assert.equal(passwordStrength("abcdefgh").score, 1);
  assert.equal(passwordStrength("abcdefgh12").score, 2);
  assert.equal(passwordStrength("Abcdefgh12345!").score, 3);
});

test("isUuid accepts only well-formed ids", () => {
  assert.equal(isUuid("3f2b8c1e-9a4d-4e6f-8b1a-0c2d3e4f5a6b"), true);
  assert.equal(isUuid("not-a-uuid"), false);
  assert.equal(isUuid("3f2b8c1e-9a4d-4e6f-8b1a-0c2d3e4f5a6b; drop table"), false);
});

test("any signed-in role can open the profile, with no permissions at all", () => {
  assert.equal(canAccessPath([], "/perfil"), true);
  assert.equal(canAccessPath([], "/perfil/"), true);
  assert.equal(canAccessPath([], "/usuarios"), false);
});
