"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CircleCheck, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { changeMedicoPassword } from "../actions";
import { MEDICO_PASSWORD_MIN } from "@/lib/medico-rules";

const inputClass =
  "block h-12 w-full rounded-xl border border-input bg-card px-4 text-base text-foreground disabled:opacity-70";

function PasswordField({
  id,
  name,
  label,
  autoComplete,
  disabled,
  invalid,
  describedBy,
  visible,
  hint,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  disabled: boolean;
  invalid: boolean;
  describedBy?: string;
  visible: boolean;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        required
        autoComplete={autoComplete}
        disabled={disabled}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        className={`${inputClass} mt-1.5`}
      />
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function MedicoChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changeMedicoPassword, null);
  const [visible, setVisible] = useState(false);
  const errorId = state?.error ? "medico-change-password-error" : undefined;
  const invalid = Boolean(state?.error);

  if (state?.done) {
    return (
      <div role="status" className="space-y-4 rounded-2xl bg-success-soft p-5 text-success">
        <p className="flex items-center gap-2 font-medium">
          <CircleCheck className="size-5" aria-hidden="true" />
          Tu contraseña se actualizó.
        </p>
        <p className="text-sm">Desde ahora entras con tu usuario y la contraseña nueva.</p>
        <Link
          href="/medico"
          className="inline-flex min-h-11 items-center rounded-full border border-current px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Volver a mi perfil
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} aria-busy={pending} className="space-y-4">
      <PasswordField
        id="current"
        name="current"
        label="Contraseña actual"
        autoComplete="current-password"
        disabled={pending}
        invalid={invalid}
        describedBy={errorId}
        visible={visible}
        hint="Si nunca la cambiaste, es la temporal que te enviaron."
      />
      <PasswordField
        id="password"
        name="password"
        label="Contraseña nueva"
        autoComplete="new-password"
        disabled={pending}
        invalid={invalid}
        describedBy={errorId}
        visible={visible}
        hint={`Mínimo ${MEDICO_PASSWORD_MIN} caracteres y distinta del usuario y de la temporal.`}
      />
      <PasswordField
        id="confirm"
        name="confirm"
        label="Repite la contraseña nueva"
        autoComplete="new-password"
        disabled={pending}
        invalid={invalid}
        describedBy={errorId}
        visible={visible}
      />
      <button
        type="button"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        aria-pressed={visible}
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        {visible ? "Ocultar contraseñas" : "Mostrar contraseñas"}
      </button>
      {state?.error ? (
        <p id="medico-change-password-error" role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="btn-green-gradient inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-white"
      >
        {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
        {pending ? "Guardando…" : "Guardar contraseña"}
      </button>
    </form>
  );
}
