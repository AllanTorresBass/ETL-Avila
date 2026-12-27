import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { greetingName, isQrToken, qrLoginPath } from "./client-qr-rules.ts";

test("accepts the tokens the app issues and nothing else", () => {
  assert.equal(isQrToken(randomBytes(32).toString("base64url")), true);
  assert.equal(isQrToken(""), false);
  assert.equal(isQrToken("short"), false);
  assert.equal(isQrToken(`${"a".repeat(42)}/`), false);
  assert.equal(isQrToken(`${"a".repeat(43)}x`), false);
});

test("builds the portal path from the token", () => {
  assert.equal(qrLoginPath("abc"), "/portal/acceso/abc");
});

test("greets by first name only", () => {
  assert.equal(greetingName("MARIA ELENA PEREZ"), "Maria");
  assert.equal(greetingName("  juan  "), "Juan");
  assert.equal(greetingName(null), "");
});
