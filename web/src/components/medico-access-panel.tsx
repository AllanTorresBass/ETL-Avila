"use client";

import { useActionState, useEffect, useRef } from "react";
import { LoaderCircle, LogIn, MessageCircle, Smartphone } from "lucide-react";
import { startMedicoImpersonation } from "@/app/medico/impersonation-actions";
import { manageMedicoAccess } from "@/app/medicos/[id]/medico-access-actions";

type Props = {
  medicoId: string;
  doctorName: string;
  suggestedLogin: string;
  canImpersonate: boolean;
  account: {
    login: string;
    active: boolean;
    passwordChanged: boolean;
    lastLoginAt: string | null;
  } | null;
};

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

function whatsAppHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function credentialMessage(doctorName: string, login: string, password: string, portalUrl: string): string {
  return [
    `Hola ${doctorName},`,
    "",
    "Te compartimos el acceso al portal de médicos de Ávila GPS:",
    "",
    `Enlace: ${portalUrl}`,
    `Usuario: ${login}`,
    `Contraseña temporal: ${password}`,
    "",
    "Por favor cámbiala al entrar.",
  ].join("\n");
}

export function MedicoAccessPanel({ medicoId, doctorName, suggestedLogin, canImpersonate, account }: Props) {
  const [state, formAction, pending] = useActionState(manageMedicoAccess, null);
  const openedFor = useRef<string | null>(null);

  useEffect(() => {
    const access = state?.access;
    if (!access?.initialPassword) return;
    const key = `${access.login}:${access.initialPassword}:${access.url}`;
    if (openedFor.current === key) return;
    openedFor.current = key;
    const message = credentialMessage(doctorName, access.login, access.initialPassword, access.url);
    window.open(whatsAppHref(message), "_blank", "noopener,noreferrer");
  }, [state?.access, doctorName]);

  return (
    <div className="space-y-4">
      <form action={formAction} aria-busy={pending} className="space-y-4">
        <input type="hidden" name="medicoId" value={medicoId} />

        {account ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Usuario</dt>
              <dd className="font-medium">{account.login}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Contraseña</dt>
              <dd className="font-medium">
                {!account.active
                  ? "Acceso desactivado"
                  : account.passwordChanged
                    ? "La cambió el médico"
                    : "Inicial: la temporal compartida"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Último ingreso</dt>
              <dd className="font-medium">
                {account.lastLoginAt ? new Date(account.lastLoginAt).toLocaleString("es-VE") : "Nunca"}
              </dd>
            </div>
          </dl>
        ) : suggestedLogin ? (
          <p className="text-sm text-muted-foreground">
            Se creará el usuario <strong className="text-foreground">{suggestedLogin}</strong> (u otro con sufijo si ya
            existe). La contraseña inicial es la temporal configurada en el servidor. Al crear o restablecer se abre
            WhatsApp para que elijas el chat en tu teléfono.
          </p>
        ) : (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            El nombre de este médico no alcanza para crear un usuario. Corrige el nombre en la ficha.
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
              <MessageCircle className="size-4" aria-hidden="true" />
              Crear acceso y enviar por WhatsApp
            </button>
          ) : null}
          {account?.active && !account.passwordChanged ? (
            <button
              type="submit"
              name="intent"
              value="reveal"
              disabled={pending}
              className={`${buttonClass} btn-green-gradient border-transparent text-white`}
            >
              {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
              <MessageCircle className="size-4" aria-hidden="true" />
              Enviar por WhatsApp
            </button>
          ) : null}
          {account?.active && account.passwordChanged ? (
            <button
              type="submit"
              name="intent"
              value="reset"
              disabled={pending}
              className={`${buttonClass} btn-green-gradient border-transparent text-white`}
            >
              {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
              <MessageCircle className="size-4" aria-hidden="true" />
              Restablecer y enviar por WhatsApp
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
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={state.access.qr}
                alt="Código QR que abre el ingreso al portal de médicos"
                width={176}
                height={176}
                className="size-44 shrink-0 rounded-2xl border border-border"
              />
              <div className="min-w-0 space-y-2 text-sm">
                <p className="flex items-center gap-2 font-medium">
                  <Smartphone className="size-4 text-info" aria-hidden="true" />
                  {state.notice} WhatsApp debería abrirse para que elijas el chat.
                </p>
                <p className="text-muted-foreground">
                  Usuario <strong className="text-foreground">{state.access.login}</strong>
                  {state.access.initialPassword ? (
                    <>
                      {" "}
                      · Contraseña temporal{" "}
                      <strong className="text-foreground">{state.access.initialPassword}</strong>
                    </>
                  ) : null}
                </p>
                <label htmlFor="medico-portal-url" className="block text-xs text-muted-foreground">
                  Enlace del portal
                  <input
                    id="medico-portal-url"
                    readOnly
                    value={state.access.url}
                    onFocus={(event) => event.currentTarget.select()}
                    className="mt-1 block h-10 w-full rounded-xl border border-input bg-card px-3 text-xs text-foreground"
                  />
                </label>
                {state.access.initialPassword ? (
                  <a
                    href={whatsAppHref(
                      credentialMessage(
                        doctorName,
                        state.access.login,
                        state.access.initialPassword,
                        state.access.url,
                      ),
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${buttonClass} mt-1`}
                  >
                    <MessageCircle className="size-4" aria-hidden="true" />
                    Abrir WhatsApp de nuevo
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </form>

      {canImpersonate && account?.active ? (
        <form action={startMedicoImpersonation}>
          <input type="hidden" name="medicoId" value={medicoId} />
          <button type="submit" className={buttonClass}>
            <LogIn className="size-4" aria-hidden="true" />
            Entrar como este médico
          </button>
        </form>
      ) : null}
    </div>
  );
}
