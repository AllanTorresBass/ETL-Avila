import assert from "node:assert/strict";
import test from "node:test";
import { foldPersonQuery, hasUsablePersonName, personSearchPlan } from "./person-fold.ts";

test("folds accents the same way as name_folded", () => {
  assert.equal(foldPersonQuery("  María  Núñez "), "maria nunez");
  assert.equal(foldPersonQuery("ÁÉÍÓÚÑ"), "aeioun");
});

test("each word is a filter and a short query does not search", () => {
  const named = personSearchPlan("María González", "");
  assert.equal(named.useName, "1");
  assert.equal(named.useCi, "0");
  assert.deepEqual(named.tokens.slice(0, 2), ["maria", "gonzalez"]);
  assert.equal(personSearchPlan("Ma", "").tooShort, true);
  assert.equal(personSearchPlan("Mar", "").useName, "1");
  assert.equal(personSearchPlan("", "12").tooShort, true);
  assert.equal(personSearchPlan("", "123").useCi, "1");
});

test("a cédula keeps its digits and ignores the letters", () => {
  const plan = personSearchPlan("Pérez", "V-12.345.678");
  assert.equal(plan.useName, "1");
  assert.equal(plan.useCi, "1");
  assert.equal(plan.ci, "12345678");
  assert.equal(plan.tooShort, false);
});

test("like wildcards in a name stay literal", () => {
  const plan = personSearchPlan("100% Ana", "");
  assert.equal(plan.tokens[0], "100\\%");
  assert.equal(plan.tokens[1], "ana");
});

test("a blank name is not usable for an appointment ficha", () => {
  assert.equal(hasUsablePersonName("Ana Perez"), true);
  assert.equal(hasUsablePersonName("  "), false);
  assert.equal(hasUsablePersonName(""), false);
  assert.equal(hasUsablePersonName(null), false);
});
