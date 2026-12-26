import assert from "node:assert/strict";
import test from "node:test";
import { checkResultadoFile, isResultadoPathname, sniffResultadoType } from "./estudio-resultado-rules.ts";

test("sniffs jpeg png webp and pdf", () => {
  assert.equal(sniffResultadoType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))?.extension, "jpg");
  assert.equal(sniffResultadoType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.extension, "png");
  const webp = new Uint8Array(12);
  webp.set([0x52, 0x49, 0x46, 0x46], 0);
  webp.set([0x57, 0x45, 0x42, 0x50], 8);
  assert.equal(sniffResultadoType(webp)?.extension, "webp");
  assert.equal(sniffResultadoType(Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d]))?.extension, "pdf");
});

test("rejects a renamed text file", () => {
  const text = Uint8Array.from([0x68, 0x6f, 0x6c, 0x61]);
  assert.deepEqual(checkResultadoFile(text.length, text), { ok: false, error: "tipo" });
});

test("pathname stays under the cita prefix", () => {
  const cita = "00000000-0000-0000-0000-000000000001";
  assert.equal(isResultadoPathname(`estudio-resultados/${cita}/file-abc.pdf`, cita), true);
  assert.equal(isResultadoPathname(`estudio-resultados/${cita}/../secret.pdf`, cita), false);
});
