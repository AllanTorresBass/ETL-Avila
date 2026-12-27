"use client";

import { useEffect, useState } from "react";
import { searchPatientsAction } from "@/app/(reader)/citas/actions";
import type { PersonMatch, PersonSearch } from "@/lib/cita-data";

const fieldClass =
  "mt-1 block w-full rounded-xl border border-border bg-card px-4 py-2.5 text-sm text-foreground";

const IDLE: PersonSearch = { matches: [], truncated: false, tooShort: false };

function digits(value: string): string {
  return value.replace(/\D/g, "");
}

function readyToSearch(name: string, cedula: string): boolean {
  return name.trim().length > 2 || digits(cedula).length > 2;
}

function personLine(person: PersonMatch): string {
  const parts = [person.full_name || "Sin nombre"];
  if (person.identity_number) parts.push(person.identity_number);
  if (person.phone) parts.push(person.phone);
  return parts.join(" · ");
}

export function CitaPersonSearch({
  initialName,
  initialCedula,
  initialFound,
  initialPerson = null,
  lockPerson = false,
}: {
  initialName: string;
  initialCedula: string;
  initialFound: PersonSearch;
  initialPerson?: PersonMatch | null;
  lockPerson?: boolean;
}) {
  const [name, setName] = useState(initialPerson?.full_name || initialName);
  const [cedula, setCedula] = useState(initialPerson?.identity_number || initialCedula);
  const [phone, setPhone] = useState(initialPerson?.phone || "");
  const [chosen, setChosen] = useState<PersonMatch | null>(initialPerson);
  const [remote, setRemote] = useState<PersonSearch>(initialFound);
  const [remoteKey, setRemoteKey] = useState(() =>
    readyToSearch(initialName, initialCedula) ? `${initialName}\n${initialCedula}` : "",
  );
  const key = `${name}\n${cedula}`;
  const ready = readyToSearch(name, cedula);
  const searching = !chosen && ready && remoteKey !== key;
  const found = chosen || !ready ? { ...IDLE, tooShort: !chosen && (name.trim().length > 0 || cedula.trim().length > 0) } : remote;

  useEffect(() => {
    if (chosen || !ready || remoteKey === key) return;
    let cancel = false;
    const handle = window.setTimeout(() => {
      void searchPatientsAction(name, cedula).then((next) => {
        if (cancel) return;
        setRemote(next);
        setRemoteKey(key);
      });
    }, 350);
    return () => {
      cancel = true;
      window.clearTimeout(handle);
    };
  }, [cedula, chosen, key, name, ready, remoteKey]);

  function choose(person: PersonMatch) {
    setChosen(person);
    setName(person.full_name || "");
    setCedula(person.identity_number || "");
    setPhone(person.phone || "");
  }

  function changePerson() {
    setChosen(null);
    setName("");
    setCedula("");
    setPhone("");
    setRemote(IDLE);
    setRemoteKey("");
  }

  return (
    <div className="space-y-4">
      {chosen ? <input type="hidden" name="person_id" value={chosen.id} /> : null}
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1 text-xs font-medium text-muted-foreground">
          Nombre
          <input
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            readOnly={Boolean(chosen)}
            autoComplete="name"
            className={fieldClass}
          />
        </label>
        <label className="w-40 text-xs font-medium text-muted-foreground">
          Cédula
          <input
            name="cedula"
            value={cedula}
            onChange={(event) => setCedula(event.target.value)}
            readOnly={Boolean(chosen)}
            autoComplete="off"
            className={fieldClass}
          />
        </label>
      </div>
      {chosen ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand/10 px-4 py-3">
          <p className="text-sm font-medium text-foreground">{personLine(chosen)}</p>
          {lockPerson ? null : (
            <button type="button" onClick={changePerson} className="text-xs font-medium text-brand">
              Cambiar paciente
            </button>
          )}
        </div>
      ) : null}
      {!chosen && searching ? <p className="text-sm text-muted-foreground">Buscando…</p> : null}
      {!chosen && found.matches.length > 0 ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Personas que coinciden</legend>
          {found.matches.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => choose(person)}
              className="flex min-h-11 w-full items-center rounded-2xl px-3 text-left text-sm hover:bg-brand/10"
            >
              {personLine(person)}
            </button>
          ))}
          {found.truncated ? (
            <p className="text-sm text-muted-foreground">Hay más coincidencias. Agrega el apellido o la cédula.</p>
          ) : null}
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="create_new" value="1" />
            Crear un paciente nuevo con este nombre
          </label>
        </fieldset>
      ) : null}
      {!chosen && found.matches.length === 0 && found.tooShort ? (
        <p className="text-sm text-muted-foreground">Escribe más de dos caracteres del nombre o de la cédula.</p>
      ) : null}
      {!chosen && found.matches.length === 0 && !found.tooShort && ready && !searching ? (
        <p className="text-sm text-muted-foreground">Ninguna persona coincide. Se crea la ficha al guardar.</p>
      ) : null}
      {!chosen && found.matches.length === 0 && !found.tooShort && !ready && !searching ? (
        <p className="text-sm text-muted-foreground">La lista se filtra al pasar de dos caracteres.</p>
      ) : null}
      <label className="block text-xs font-medium text-muted-foreground">
        Teléfono, opcional
        <input
          name="phone"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          autoComplete="tel"
          className={fieldClass}
        />
      </label>
    </div>
  );
}
