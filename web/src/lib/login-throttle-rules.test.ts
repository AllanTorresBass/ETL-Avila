import assert from "node:assert/strict";
import test from "node:test";
import { clientIp, isThrottled } from "./login-throttle-rules.ts";

test("allows up to the per-email limit and blocks the next attempt", () => {
  assert.equal(isThrottled({ byEmail: 5, byIp: 5 }), false);
  assert.equal(isThrottled({ byEmail: 6, byIp: 6 }), true);
});

test("blocks an IP that sprays many emails", () => {
  assert.equal(isThrottled({ byEmail: 1, byIp: 30 }), false);
  assert.equal(isThrottled({ byEmail: 1, byIp: 31 }), true);
});

test("reads the client IP from proxy headers", () => {
  const headers = (values: Record<string, string>) => ({ get: (name: string) => values[name] ?? null });
  assert.equal(clientIp(headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" })), "203.0.113.9");
  assert.equal(clientIp(headers({ "x-real-ip": "198.51.100.4", "x-forwarded-for": "1.1.1.1" })), "198.51.100.4");
  assert.equal(clientIp(headers({})), "unknown");
});
