import assert from "node:assert/strict";
import test from "node:test";
import {
  READER_ENTRY_PATHS,
  can,
  canAccessPath,
  canMoveCitaStatus,
  landingPath,
  lockedRolePermissions,
  roleCodeFromName,
  uncoveredReaderPaths,
} from "./access.ts";

test("every reader path has a gate", () => {
  assert.deepEqual(uncoveredReaderPaths(READER_ENTRY_PATHS), []);
});

test("seeded lector can read and create citas but not manage them", () => {
  const lector = ["personas.read", "facturas.read", "citas.read", "paneles.read"];
  assert.equal(canAccessPath(lector, "/citas"), true);
  assert.equal(canAccessPath(lector, "/citas/nueva"), true);
  assert.equal(canAccessPath(["personas.read"], "/citas/nueva"), false);
  assert.equal(canAccessPath(lector, "/usuarios"), false);
  assert.equal(can(lector, "citas.manage"), false);
});

test("staff home is /inicio and / is not a reader path", () => {
  assert.equal(canAccessPath(["personas.read"], "/inicio"), true);
  assert.equal(canAccessPath(["personas.read"], "/"), false);
});

test("contenido stays behind contenido.manage", () => {
  assert.equal(canAccessPath(["contenido.manage"], "/contenido"), true);
  assert.equal(canAccessPath(["contenido.manage"], "/contenido/equipo"), true);
  assert.equal(canAccessPath(["personas.read"], "/contenido"), false);
  assert.equal(canAccessPath(["medicos.read"], "/contenido/vista-previa"), false);
});

test("cuentas answers for facturas or paneles", () => {
  assert.equal(canAccessPath(["facturas.read"], "/api/v1/cuentas"), true);
  assert.equal(canAccessPath(["paneles.read"], "/api/v1/cuentas"), true);
  assert.equal(canAccessPath(["citas.read"], "/api/v1/cuentas"), false);
});

test("unknown paths fail closed", () => {
  assert.equal(canAccessPath(["personas.read"], "/otro"), false);
});

test("landing avoids a forbidden home", () => {
  assert.equal(landingPath(["citas.read"]), "/citas");
  assert.equal(landingPath([]), "/forbidden");
});

test("super admin keeps account and role permissions", () => {
  assert.deepEqual(lockedRolePermissions("super_admin"), ["users.manage", "roles.manage", "users.impersonate"]);
  assert.deepEqual(lockedRolePermissions("lector"), []);
});

test("role codes stay in the database shape", () => {
  assert.equal(roleCodeFromName("Recepción"), "recepcion");
  assert.equal(roleCodeFromName("  "), "");
});

test("a finished cita does not move again", () => {
  assert.equal(canMoveCitaStatus("solicitada", "confirmada"), true);
  assert.equal(canMoveCitaStatus("confirmada", "cancelada"), true);
  assert.equal(canMoveCitaStatus("realizada", "cancelada"), false);
  assert.equal(canMoveCitaStatus("cancelada", "confirmada"), false);
});
