"use client";

import { useActionState } from "react";
import { LoaderCircle, Smartphone } from "lucide-react";
import { manageClientAccess } from "@/app/personas/[id]/client-access-actions";

type Props = {
  personId: string;
  suggestedLogin: string;
  account: {
    login: string;
    active: boolean;
    activated: boolean;
    activatedAt: string | null;
    lastLoginAt: string | null;
    pendingInviteUntil: string | null;
  } | null;
};

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

export function ClientAccessPanel({ personId, suggestedLogin, account }: Props) {
  const [state, formAction, pending] = useActionState(manageClientAccess, null);

  return (
    <form action={formAction} aria-busy={pending} className="space-y-4">
      <input type="hidden" name="personId" value={personId} />

      {account ? (
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Usuario</dt>
            <dd className="font-medium">{account.login}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Estado</dt>
            <dd className="font-medium">
              {!account.active ? "Desactivado" : account.activated ? "Activo" : "Esperando que cree su contraseña"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Último ingreso</dt>
            <dd className="font-medium">{account.lastLoginAt ? new Date(account.lastLoginAt).toLocaleString("es-VE") : "Nunca"}</dd>
          </div>
        </dl>
      ) : (
        <label htmlFor="client-login" className="block text-sm font-medium">
          Usuario del cliente
          <input
            id="client-login"
            name="login"
            defaultValue={suggestedLogin}
            required
            minLength={4}
            maxLength={24}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby="client-login-hint"
            className="mt-1.5 block h-11 w-full max-w-xs rounded-xl border border-input bg-card px-4 text-base"
          />
          <span id="client-login-hint" className="mt-1 block text-xs font-normal text-muted-foreground">
            Entre 4 y 20 letras o números. Se propone el número de documento.
          </span>
        </label>
      )}

      <div className="flex flex-wrap gap-2">
        {!account ? (
          <button type="submit" name="intent" value="create" disabled={pending} className={`${buttonClass} btn-green-gradient border-transparent text-white`}>
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
            Crear acceso y generar QR
          </button>
        ) : null}
        {account?.active && !account.activated ? (
          <button type="submit" name="intent" value="invite" disabled={pending} className={buttonClass}>
            Generar enlace y QR nuevos
          </button>
        ) : null}
        {account?.active && account.activated ? (
          <button type="submit" name="intent" value="reset" disabled={pending} className={buttonClass}>
            Olvidó su contraseña: generar QR nuevo
          </button>
        ) : null}
        {account?.active ? (
          <button type="submit" name="intent" value="deactivate" disabled={pending} className={`${buttonClass} text-danger`}>
            Desactivar acceso
          </button>
        ) : null}
        {account && !account.active ? (
          <button type="submit" name="intent" value="activate" disabled={pending} className={buttonClass}>
            Reactivar acceso
          </button>
        ) : null}
      </div>

      <div aria-live="polite">
        {state?.error ? (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        {state?.notice && !state.invite ? (
          <p className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">{state.notice}</p>
        ) : null}
        {state?.invite ? (
          <div className="flex flex-col gap-4 rounded-2xl border border-border p-4 sm:flex-row sm:items-center">
            {/* A data URL, so next/image adds nothing here. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={state.invite.qr}
              alt={`Código QR para que ${state.invite.login} cree su contraseña`}
              width={176}
              height={176}
              className="size-44 shrink-0 rounded-2xl border border-border"
            />
            <div className="min-w-0 space-y-2 text-sm">
              <p className="flex items-center gap-2 font-medium">
                <Smartphone className="size-4 text-info" aria-hidden="true" />
                {state.notice} Pídele que escanee el código con su teléfono.
              </p>
              <p className="text-muted-foreground">
                Sirve una sola vez y vence en {state.invite.hours} horas. Al abrirlo, el cliente crea su contraseña. Su usuario es{" "}
                <strong className="text-foreground">{state.invite.login}</strong>.
              </p>
              <label htmlFor="invite-url" className="block text-xs text-muted-foreground">
                Enlace (para enviarlo por mensaje)
                <input
                  id="invite-url"
                  readOnly
                  value={state.invite.url}
                  onFocus={(event) => event.currentTarget.select()}
                  className="mt-1 block h-10 w-full rounded-xl border border-input bg-card px-3 text-xs text-foreground"
                />
              </label>
            </div>
          </div>
        ) : null}
      </div>
    </form>
  );
}
