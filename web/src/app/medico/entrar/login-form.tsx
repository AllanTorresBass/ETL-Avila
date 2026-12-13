"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { AfterHydration } from "@/components/after-hydration";
import { medicoSignIn } from "../actions";

export function MedicoLoginForm() {
  const [state, formAction, pending] = useActionState(medicoSignIn, null);
  const [visible, setVisible] = useState(false);
  const errorId = state?.error ? "medico-login-error" : undefined;

  return (
    <form action={formAction} aria-busy={pending} className="w-full">
      <p className="text-xs font-medium tracking-wider text-info uppercase">Acceso de médicos</p>
      <h1 className="mt-1 text-3xl font-medium tracking-tight text-balance">Ingresa a tu portal</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Consulta tu perfil, pacientes e informes. Si aún no tienes usuario, pídelo en la clínica.
      </p>
      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="login" className="block text-sm font-medium text-foreground">
            Usuario
          </label>
          <div className="mt-1.5" suppressHydrationWarning>
            <AfterHydration placeholderClassName="h-12 w-full rounded-xl border border-input bg-card">
              <input
                id="login"
                name="login"
                required
                autoFocus
                suppressHydrationWarning
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                disabled={pending}
                aria-invalid={state?.error ? true : undefined}
                aria-describedby={errorId}
                className="block h-12 w-full rounded-xl border border-input bg-card px-4 text-base text-foreground disabled:opacity-70"
              />
            </AfterHydration>
          </div>
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-foreground">
            Contraseña
          </label>
          <div className="relative mt-1.5">
            <AfterHydration placeholderClassName="h-12 w-full rounded-xl border border-input bg-card">
              <input
                id="password"
                name="password"
                type={visible ? "text" : "password"}
                required
                autoComplete="current-password"
                enterKeyHint="go"
                disabled={pending}
                aria-invalid={state?.error ? true : undefined}
                aria-describedby={errorId}
                className="block h-12 w-full rounded-xl border border-input bg-card px-4 pr-12 text-base text-foreground disabled:opacity-70"
              />
            </AfterHydration>
            <button
              type="button"
              className="absolute inset-y-1 right-1 flex w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={visible}
              onClick={() => setVisible((value) => !value)}
            >
              {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
        {state?.error ? (
          <p id="medico-login-error" role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="btn-green-gradient inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-white"
        >
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Entrando…" : "Entrar"}
        </button>
      </div>
      <div className="mt-6 space-y-2 text-sm text-muted-foreground">
        <p>
          ¿Eres paciente?{" "}
          <Link href="/portal/entrar" className="font-medium text-info underline-offset-4 hover:underline">
            Ir al portal de clientes
          </Link>
        </p>
        <p>
          ¿Personal de la clínica?{" "}
          <Link href="/sign-in" className="font-medium text-info underline-offset-4 hover:underline">
            Entrar como personal
          </Link>
        </p>
      </div>
    </form>
  );
}
