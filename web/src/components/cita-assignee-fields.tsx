"use client";

import { useMemo, useState } from "react";
import { SearchSelect } from "@/components/search-select";
import type { CitaAssigneeCatalog } from "@/lib/cita-data";

export function CitaAssigneeFields({
  catalog,
  defaultKind,
  defaultMedicoId,
  defaultServicio,
  defaultExam,
  lockEstudio = false,
}: {
  catalog: CitaAssigneeCatalog;
  defaultKind: "consulta" | "estudio";
  defaultMedicoId: string;
  defaultServicio: string;
  defaultExam: string;
  lockEstudio?: boolean;
}) {
  const doctor = catalog.medicos.find((item) => item.id === defaultMedicoId);
  const servicioOk = catalog.servicios.some((item) => item.code === defaultServicio);
  const initialExam = catalog.examenes.find(
    (item) => item.servicio === defaultServicio && (item.code === defaultExam || item.label === defaultExam),
  );
  const [kind, setKind] = useState(lockEstudio ? "estudio" : defaultKind);
  const [especialidad, setEspecialidad] = useState(doctor?.primary ?? "");
  const [medicoId, setMedicoId] = useState(doctor ? defaultMedicoId : "");
  const [servicio, setServicio] = useState(servicioOk ? defaultServicio : "");
  const [exam, setExam] = useState(initialExam?.code ?? "");

  const doctors = useMemo(
    () => catalog.medicos.filter((item) => item.specialties.includes(especialidad)),
    [catalog.medicos, especialidad],
  );
  const exams = useMemo(
    () => catalog.examenes.filter((item) => item.servicio === servicio),
    [catalog.examenes, servicio],
  );
  const specialties = useMemo(
    () =>
      catalog.especialidades.map((item) => ({
        value: item.code,
        label: item.name,
        group: item.area,
        nested: item.level === 2,
      })),
    [catalog.especialidades],
  );

  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-2 text-xs font-medium text-muted-foreground">Asignar a</legend>
      {lockEstudio ? <input type="hidden" name="kind" value="estudio" /> : null}
      {lockEstudio ? null : (
        <>
          <label className="flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm">
            <input
              type="radio"
              name="kind"
              value="consulta"
              checked={kind === "consulta"}
              onChange={() => setKind("consulta")}
            />
            Consulta
          </label>
          <label className="flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm">
            <input
              type="radio"
              name="kind"
              value="estudio"
              checked={kind === "estudio"}
              onChange={() => setKind("estudio")}
            />
            Estudio
          </label>
        </>
      )}
      {kind === "consulta" ? (
        <>
          <SearchSelect
            name="especialidad"
            label="Especialidad"
            value={especialidad}
            options={specialties}
            placeholder="Buscar especialidad"
            onChange={(next) => {
              setEspecialidad(next);
              setMedicoId((current) =>
                catalog.medicos.some((item) => item.id === current && item.specialties.includes(next)) ? current : "",
              );
            }}
          />
          <SearchSelect
            name="medico_id"
            label="Médico"
            value={medicoId}
            options={doctors.map((item) => ({ value: item.id, label: item.label }))}
            placeholder={especialidad ? "Buscar médico" : "Primero elige la especialidad"}
            hint={especialidad ? `${doctors.length} ${doctors.length === 1 ? "médico" : "médicos"} en esta especialidad` : undefined}
            disabled={!especialidad}
            onChange={setMedicoId}
          />
        </>
      ) : (
        <>
          {lockEstudio ? <input type="hidden" name="servicio" value={servicio} /> : null}
          {lockEstudio ? <input type="hidden" name="exam" value={exam} /> : null}
          <SearchSelect
            name={lockEstudio ? "servicio_locked" : "servicio"}
            label="Servicio"
            value={servicio}
            options={catalog.servicios.map((item) => ({ value: item.code, label: item.label }))}
            placeholder="Buscar servicio"
            disabled={lockEstudio}
            onChange={(next) => {
              setServicio(next);
              setExam((current) =>
                catalog.examenes.some((item) => item.code === current && item.servicio === next) ? current : "",
              );
            }}
          />
          <SearchSelect
            name={lockEstudio ? "exam_locked" : "exam"}
            label="Examen"
            value={exam}
            options={exams.map((item) => ({ value: item.code, label: item.label, nested: item.level === 2 }))}
            placeholder={servicio ? "Buscar examen" : "Primero elige el servicio"}
            emptyChoice={servicio ? "Sin examen específico" : undefined}
            hint={servicio ? "Opcional" : undefined}
            disabled={!servicio || lockEstudio}
            onChange={setExam}
          />
        </>
      )}
    </fieldset>
  );
}
