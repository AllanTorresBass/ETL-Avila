import assert from "node:assert/strict";
import test from "node:test";
import { formatCitaDayHeading, formatCitaRangeHeading } from "./cita-day.ts";
import {
  citaMatchesEstado,
  citaMatchesQuery,
  citaMatchesVista,
  countCitaRows,
  groupPendingByPerson,
  parseCitaEstado,
  parseCitaOrden,
  parseCitaPanel,
  parseCitaQuery,
  parseCitaVista,
  pendingDuplicateIds,
  safeCitasDeskReturn,
} from "./cita-agenda.ts";

test("Spanish day heading capitalizes only the first letter", () => {
  const heading = formatCitaDayHeading("2026-12-27");
  assert.equal(heading.startsWith("Domingo"), true);
  assert.equal(heading.includes("De Diciembre"), false);
  assert.equal(heading.includes("diciembre"), true);
});

test("range heading stays readable in Spanish", () => {
  const heading = formatCitaRangeHeading({
    desde: "2026-12-27",
    hasta: "2026-12-29",
    isRange: true,
  });
  assert.equal(heading.startsWith("Del "), true);
  assert.equal(heading.includes("De Diciembre"), false);
});

test("default vista is open citas", () => {
  assert.equal(parseCitaVista(""), "abiertas");
  assert.equal(parseCitaVista("cerradas"), "cerradas");
  assert.equal(citaMatchesVista("cancelada", "abiertas"), false);
  assert.equal(citaMatchesVista("cancelada", "cerradas"), true);
  assert.equal(citaMatchesVista("confirmada", "abiertas"), true);
});

test("day counts skip cancelled rows", () => {
  const counts = countCitaRows([
    { status: "confirmada" },
    { status: "solicitada" },
    { status: "cancelada" },
  ]);
  assert.deepEqual(counts, { active: 2, confirmadas: 1, solicitadas: 1 });
});

test("duplicate pending studies keep both ids and group by person", () => {
  const items = [
    {
      id: "a",
      personId: "p1",
      personName: "Paciente",
      estudioTipoCode: "laboratorio",
      examLabel: "Hematología completa",
      consultCitaId: "c1",
    },
    {
      id: "b",
      personId: "p1",
      personName: "Paciente",
      estudioTipoCode: "laboratorio",
      examLabel: "Hematología completa",
      consultCitaId: "c1",
    },
    {
      id: "c",
      personId: "p1",
      personName: "Paciente",
      estudioTipoCode: "rayos",
      examLabel: "Rayos X de tórax",
      consultCitaId: "c1",
    },
  ];
  const duplicates = pendingDuplicateIds(items);
  assert.equal(duplicates.has("a"), true);
  assert.equal(duplicates.has("b"), true);
  assert.equal(duplicates.has("c"), false);
  const groups = groupPendingByPerson(items);
  assert.equal(groups.length, 1);
  assert.equal(groups[0]?.items.length, 3);
});

test("desk parsers keep safe defaults", () => {
  assert.equal(parseCitaOrden(""), "hora");
  assert.equal(parseCitaOrden("medico"), "medico");
  assert.equal(parseCitaPanel(""), "agenda");
  assert.equal(parseCitaPanel("ordenes"), "ordenes");
  assert.equal(parseCitaPanel("tratamientos"), "tratamientos");
  assert.equal(parseCitaEstado("confirmada"), "confirmada");
  assert.equal(parseCitaEstado("otra"), "");
  assert.deepEqual(parseCitaQuery(" A "), { typed: "A", q: "", tooShort: true });
  assert.equal(parseCitaQuery("Ana").q, "Ana");
});

test("search folds accents and estado filters one status", () => {
  assert.equal(citaMatchesQuery("María Núñez", "maria"), true);
  assert.equal(citaMatchesQuery("María Núñez", "perez"), false);
  assert.equal(citaMatchesEstado("confirmada", "confirmada"), true);
  assert.equal(citaMatchesEstado("solicitada", "confirmada"), false);
  assert.equal(citaMatchesEstado("solicitada", ""), true);
});

test("desk return accepts only the citas list path", () => {
  assert.equal(safeCitasDeskReturn("/citas?dia=2026-12-27&panel=tratamientos"), "/citas?dia=2026-12-27&panel=tratamientos");
  assert.equal(safeCitasDeskReturn("/citas"), "/citas");
  assert.equal(safeCitasDeskReturn("/citas/nueva"), null);
  assert.equal(safeCitasDeskReturn("/citas/abc"), null);
  assert.equal(safeCitasDeskReturn("https://evil.example/citas"), null);
});
