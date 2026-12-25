import assert from "node:assert/strict";
import test from "node:test";
import { parsePublicSite, publicSiteErrors, seedPublicSite, specialistsCountWarning } from "./public-site.ts";

test("seed site is valid and keeps 45+ apart from the directory length", () => {
  const site = seedPublicSite();
  assert.deepEqual(publicSiteErrors(site), []);
  assert.equal(site.doctors.length, 48);
  assert.match(specialistsCountWarning(site) ?? "", /45\+/);
});

test("save refuses a home unit that points at a missing appointment service", () => {
  const site = seedPublicSite();
  site.homeUnits[0].modalServiceId = "missing-service";
  assert.equal(
    publicSiteErrors(site).some((item) => item.includes("servicio de cita")),
    true,
  );
});

test("parse fills a missing payload from the seed", () => {
  const site = parsePublicSite(null);
  assert.equal(site.contact.phone1, seedPublicSite().contact.phone1);
});
