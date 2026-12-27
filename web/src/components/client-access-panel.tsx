"use client";

import { useActionState } from "react";
import { LoaderCircle, Smartphone } from "lucide-react";
import { manageClientAccess } from "@/app/(reader)/personas/[id]/client-access-actions";
import { ClientQrPrintCard } from "@/components/client-qr-print-card";

type Props = {
  personId: string;
  clientName: string;
  /** The login the account will get, taken from the person's document number. Empty when it is not usable. */
  suggestedLogin: string;
  account: {
    login: string;
    active: boolean;
    passwordChanged: boolean;
    lastLoginAt: string | null;
  } | null;
};

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

export function ClientAccessPanel({ personId, clientName, suggestedLogin, account }: Props) {
  const [state, formAction, pending] = useActionState(manageClientAccess, null);

  return (
    <form action={formAction} aria-busy={pending} className="space-y-4">
      <input type="hidden" name="personId" value={personId} />

      {account ? (
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Usuario (cédula)</dt>
            <dd className="font-medium">{account.login}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Contraseña</dt>
            <dd className="font-medium">
              {!account.active ? "Acceso desactivado" : account.passwordChanged ? "La cambió el cliente" : "Inicial: su cédula"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Último ingreso</dt>
            <dd className="font-medium">{account.lastLoginAt ? new Date(account.lastLoginAt).toLocaleString("es-VE") : "Nunca"}</dd>
          </div>
        </dl>
      ) : suggestedLogin ? (
        <p className="text-sm text-muted-foreground">
          El cliente ya puede entrar con su cédula <strong className="text-foreground">{suggestedLogin}</strong> como usuario y como
          contraseña inicial. Para que entre sin escribir nada, crea el acceso y muestra un código QR de un solo uso.
        </p>
      ) : (
        <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          Esta persona no tiene una cédula válida (entre 4 y 20 letras o números). Corrígela en su ficha para crear el acceso.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {!account ? (
          <button
            type="submit"
            name="intent"
            value="create"
            disabled={pending || !suggestedLogin}
            className={`${buttonClass} btn-green-gradient border-transparent text-white`}
          >
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
            Crear acceso y mostrar QR
          </button>
        ) : null}
        {account?.active ? (
          <button type="submit" name="intent" value="qr" disabled={pending} className={buttonClass}>
            Mostrar QR de ingreso
          </button>
        ) : null}
        {account?.active && account.passwordChanged ? (
          <button type="submit" name="intent" value="reset" disabled={pending} className={buttonClass}>
            Olvidó su contraseña: volver a su cédula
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
        {state?.notice && !state.access ? (
          <p className="rounded-2xl bg-success-soft px-4 py-3 text-sm text-success">{state.notice}</p>
        ) : null}
        {state?.access ? (
          <div className="flex flex-col gap-4 rounded-2xl border border-border p-4 sm:flex-row sm:items-center">
            {/* A data URL, so next/image adds nothing here. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={state.access.qr}
              alt="Código QR que abre el ingreso al portal del cliente"
              width={176}
              height={176}
              className="size-44 shrink-0 rounded-2xl border border-border"
            />
            <div className="min-w-0 space-y-2 text-sm">
              <p className="flex items-center gap-2 font-medium">
                <Smartphone className="size-4 text-info" aria-hidden="true" />
                {state.notice} Pídele que lo escanee con la cámara de su teléfono.
              </p>
              <p className="text-muted-foreground">
                Entra sin escribir nada. Sirve una sola vez y vence en {state.access.expiresInMinutes} minutos; si se vence, genera otro.
                Si prefiere escribir, su usuario es la cédula <strong className="text-foreground">{state.access.login}</strong>.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <ClientQrPrintCard
                  clientName={clientName}
                  qr={state.access.qr}
                  login={state.access.login}
                  portalUrl={state.access.portalUrl}
                  expiresAt={state.access.expiresAt}
                  passwordIsLogin={state.access.passwordIsLogin}
                />
                <span className="text-xs text-muted-foreground">Imprímela y entrégala en el momento: el código vence.</span>
              </div>
              <label htmlFor="portal-url" className="block text-xs text-muted-foreground">
                Enlace de un solo uso (para enviarlo por mensaje)
                <input
                  id="portal-url"
                  readOnly
                  value={state.access.url}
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
