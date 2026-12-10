"use client";

import { useState } from "react";
import type { MedicoOption, ServicioOption } from "@/lib/cita-data";

const fieldClass =
  "mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground";

export function CitaAssigneeFields({
  medicos,
  servicios,
  defaultKind,
  defaultMedicoId,
  defaultServicio,
  defaultExam,
}: {
  medicos: MedicoOption[];
  servicios: ServicioOption[];
  defaultKind: "consulta" | "estudio";
  defaultMedicoId: string;
  defaultServicio: string;
  defaultExam: string;
}) {
  const [kind, setKind] = useState(defaultKind);
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-2 text-xs font-medium text-muted-foreground">Asignar a</legend>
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
      <label className="block text-xs font-medium text-muted-foreground sm:col-span-2">
        Médico
        <select name="medico_id" defaultValue={defaultMedicoId} disabled={kind !== "consulta"} className={fieldClass}>
          <option value="">Elige un médico</option>
          {medicos.map((medico) => (
            <option key={medico.id} value={medico.id}>
              {medico.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-medium text-muted-foreground">
        Servicio
        <select name="servicio" defaultValue={defaultServicio} disabled={kind !== "estudio"} className={fieldClass}>
          <option value="">Elige un servicio</option>
          {servicios.map((servicio) => (
            <option key={servicio.code} value={servicio.code}>
              {servicio.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-medium text-muted-foreground">
        Examen, opcional
        <input name="exam" defaultValue={defaultExam} disabled={kind !== "estudio"} className={fieldClass} />
      </label>
    </fieldset>
  );
}
