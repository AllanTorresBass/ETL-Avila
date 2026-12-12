import assert from "node:assert/strict";
import test from "node:test";
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  isValidLogin,
  canonicalLogin,
  loginAliases,
  normalizeLogin,
  passwordIsInitialCedula,
  portalCedulaDigits,
  passwordAttempts,
  passwordIssue,
  suggestLogin,
} from "./client-rules.ts";

test("normalizeLogin keeps lowercase letters and digits only", () => {
  assert.equal(normalizeLogin("V-12.345.678"), "v12345678");
  assert.equal(normalizeLogin("  María_01 "), "mara01");
});

test("isValidLogin enforces 4 to 20 letters or digits", () => {
  assert.equal(isValidLogin("abc"), false);
  assert.equal(isValidLogin("abcd"), true);
  assert.equal(isValidLogin("a".repeat(20)), true);
  assert.equal(isValidLogin("a".repeat(21)), false);
  assert.equal(isValidLogin("ab cd"), false);
  assert.equal(isValidLogin("ABCD"), false);
});

test("suggestLogin proposes the identity number only when it fits", () => {
  assert.equal(suggestLogin("V-12345678"), "v12345678");
  assert.equal(suggestLogin("V-1"), "");
  assert.equal(suggestLogin(null), "");
  assert.equal(suggestLogin(undefined), "");
});

test("a stored cédula of digits becomes the V the card prints", () => {
  assert.equal(suggestLogin("12345678", "cedula"), "v12345678");
  assert.equal(suggestLogin("12.345.678", "cedula"), "v12345678");
  assert.equal(suggestLogin("V-12345678", "cedula"), "v12345678");
  assert.equal(suggestLogin("12345678", "pasaporte"), "12345678");
  assert.equal(canonicalLogin("12345678"), "v12345678");
  assert.equal(canonicalLogin("v12345678"), "v12345678");
  assert.deepEqual(loginAliases("v12345678"), ["v12345678", "12345678"]);
  assert.deepEqual(loginAliases("12345678"), ["12345678", "v12345678"]);
  assert.deepEqual(loginAliases("e12345678"), ["e12345678"]);
});

test("passwordIssue checks length, login reuse and confirmation in order", () => {
  assert.equal(passwordIssue("short", "short", "v12345678"), "short");
  assert.equal(passwordIssue("x".repeat(PASSWORD_MAX + 1), "x".repeat(PASSWORD_MAX + 1), "v12345678"), "long");
  assert.equal(passwordIssue("v12345678", "v12345678", "v12345678"), "same_as_login");
  assert.equal(passwordIssue("12345678", "12345678", "v12345678"), "same_as_login");
  assert.equal(passwordIssue("V-1234-5678", "V-1234-5678", "v12345678"), "same_as_login");
  assert.equal(passwordIssue("clave-segura-1", "clave-segura-2", "v12345678"), "mismatch");
  assert.equal(passwordIssue("clave-segura-1", "clave-segura-1", "v12345678"), null);
  assert.equal(passwordIssue("x".repeat(PASSWORD_MIN), "x".repeat(PASSWORD_MIN), "v12345678"), null);
});

test("only a real cédula password can open a portal account", () => {
  assert.equal(portalCedulaDigits("12345678"), "12345678");
  assert.equal(portalCedulaDigits("v12345678"), "12345678");
  assert.equal(portalCedulaDigits("V-12.345.678"), "12345678");
  assert.equal(passwordIsInitialCedula("12345678", "v12345678"), true);
  assert.equal(passwordIsInitialCedula("v12345678", "12345678"), true);
  assert.equal(passwordIsInitialCedula("V-12.345.678", "v12345678"), true);
  assert.equal(passwordIsInitialCedula("otra-clave-1", "v12345678"), false);
  assert.equal(passwordIsInitialCedula("v12345678", "v12345678", true), false);
  assert.equal(portalCedulaDigits("ab123456"), null);
  assert.equal(passwordIsInitialCedula("ab123456", "ab123456"), false);
  assert.equal(portalCedulaDigits("20231234"), null);
  assert.equal(passwordIsInitialCedula("20231234", "20231234"), false);
  assert.equal(portalCedulaDigits("e12345678"), null);
  assert.equal(passwordIsInitialCedula("e12345678", "e12345678"), false);
});

test("passwordAttempts accepts the document number in any format until the client changes it", () => {
  assert.deepEqual(passwordAttempts("V-12.345.678", false), ["V-12.345.678", "v12345678", "12345678"]);
  assert.deepEqual(passwordAttempts("v12345678", false), ["v12345678", "12345678"]);
  assert.deepEqual(passwordAttempts("12345678", false), ["12345678", "v12345678"]);
  assert.deepEqual(passwordAttempts("V-12.345.678", true), ["V-12.345.678"]);
  assert.deepEqual(passwordAttempts("---", false), ["---"]);
});
