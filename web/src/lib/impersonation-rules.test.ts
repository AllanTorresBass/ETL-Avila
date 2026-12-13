import assert from "node:assert/strict";
import test from "node:test";
import { shouldMintSession, viewingAnotherAccount } from "./impersonation-rules.ts";

const actor = { id: "3f2b8c1e-9a4d-4e6f-8b1a-0c2d3e4f5a6b", email: "admin@example.com", fullName: "Admin" };

test("a normal sign-in can edit staff and replace its own cookie", () => {
  assert.equal(viewingAnotherAccount(null), false);
  assert.equal(shouldMintSession(true, false), true);
  assert.equal(shouldMintSession(false, false), false);
});

test("viewing another account keeps the admin session", () => {
  assert.equal(viewingAnotherAccount(actor), true);
  assert.equal(shouldMintSession(true, true), false);
});
