"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { PASSWORD_MIN } from "@/lib/client-rules";
import { activateAccount } from "../../actions";

export function ActivateForm({ token, login }: { token: string; login: string }) {
  const [state, formAction, pending] = useActionState(activateAccount, null);
  const errorId = state?.error ? "activate-error" : undefined;

  return (
    <form action={formAction} aria-busy={pending} className="w-full">
      <input type="hidden" name="token" value={token} />
      <p className="text-xs font-medium tracking-wider text-info uppercase">Primer acceso</p>
      <h1 className="mt-1 text-3xl font-medium tracking-tight text-balance">Crea tu contraseña</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Tu usuario es <strong className="font-semibold text-foreground">{login}</strong>. Anótalo: lo usarás cada vez que entres.
      </p>
      <div className="mt-6 space-y-4">
        <label htmlFor="password" className="block text-sm font-medium text-foreground">
          Contraseña
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={PASSWORD_MIN}
            autoComplete="new-password"
            disabled={pending}
            aria-describedby={["password-hint", errorId].filter(Boolean).join(" ")}
            className="mt-1.5 block h-12 w-full rounded-xl border border-input bg-card px-4 text-base text-foreground disabled:opacity-70"
          />
        </label>
        <p id="password-hint" className="-mt-2 text-xs text-muted-foreground">
          Mínimo {PASSWORD_MIN} caracteres.
        </p>
        <label htmlFor="confirm" className="block text-sm font-medium text-foreground">
          Repite la contraseña
          <input
            id="confirm"
            name="confirm"
            type="password"
            required
            autoComplete="new-password"
            disabled={pending}
            aria-describedby={errorId}
            className="mt-1.5 block h-12 w-full rounded-xl border border-input bg-card px-4 text-base text-foreground disabled:opacity-70"
          />
        </label>
        {state?.error ? (
          <p id="activate-error" role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="btn-green-gradient inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-white"
        >
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Guardando…" : "Guardar y entrar"}
        </button>
      </div>
    </form>
  );
}
