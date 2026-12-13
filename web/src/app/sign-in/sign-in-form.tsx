"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { AfterHydration } from "@/components/after-hydration";
import { signIn } from "./actions";

const FAILED = "El correo o la contraseña no coinciden. Revísalos e intenta de nuevo.";

export interface SignInFormProps {
  nextPath: string;
  initialError: boolean;
}

export function SignInForm({ nextPath, initialError }: SignInFormProps) {
  const [state, formAction, pending] = useActionState(signIn, null);
  const [email, setEmail] = useState("");
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const message = state?.error ?? (initialError ? FAILED : "");
  const attempt = state?.attempt ?? (initialError ? 0 : -1);
  const errorId = message ? "sign-in-error" : undefined;

  useEffect(() => {
    if (attempt < 0) return;
    if (email.length > 0 && passwordRef.current) {
      passwordRef.current.value = "";
      passwordRef.current.focus();
      return;
    }
    emailRef.current?.focus();
  }, [attempt, email.length]);

  function onPasswordKey(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState("CapsLock"));
  }

  return (
    <form action={formAction} className="w-full max-w-sm rise-in" aria-busy={pending} style={{ "--i": 1 } as CSSProperties}>
      <p className="text-xs font-medium tracking-wider text-info uppercase">Acceso del personal</p>
      <h1 className="mt-1 text-3xl font-medium tracking-tight">Te damos la bienvenida</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Entra con el correo que te asignó el equipo. Si aún no tienes cuenta, pídela a un super admin.
      </p>
      <div className="mt-6 space-y-4">
        {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-foreground">
            Correo
          </label>
          <div className="mt-1.5" suppressHydrationWarning>
            <AfterHydration placeholderClassName="h-12 w-full rounded-xl border border-input bg-card">
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              required
              suppressHydrationWarning
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoFocus={!initialError}
              autoComplete="username"
              data-lpignore="true"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              inputMode="email"
              enterKeyHint="next"
              disabled={pending}
              aria-invalid={message ? true : undefined}
              aria-describedby={errorId}
              className="block h-12 w-full rounded-xl border border-input bg-card px-4 text-sm text-foreground disabled:opacity-70"
            />
            </AfterHydration>
          </div>
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-foreground">
            Contraseña
          </label>
          <div className="relative mt-1.5" suppressHydrationWarning>
            <AfterHydration placeholderClassName="h-12 w-full rounded-xl border border-input bg-card">
            <input
              ref={passwordRef}
              id="password"
              name="password"
              type={visible ? "text" : "password"}
              required
              suppressHydrationWarning
              autoComplete="current-password"
              data-lpignore="true"
              enterKeyHint="go"
              disabled={pending}
              aria-invalid={message ? true : undefined}
              aria-describedby={[capsLock ? "sign-in-caps" : null, errorId].filter(Boolean).join(" ") || undefined}
              onKeyDown={onPasswordKey}
              onKeyUp={onPasswordKey}
              onBlur={() => setCapsLock(false)}
              className="block h-12 w-full rounded-xl border border-input bg-card px-4 pr-12 text-sm text-foreground disabled:opacity-70"
            />
            </AfterHydration>
            <button
              type="button"
              className="absolute inset-y-1 right-1 flex w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
              aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={visible}
              disabled={pending}
              onClick={() => setVisible((value) => !value)}
            >
              {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
          {capsLock ? (
            <p id="sign-in-caps" role="status" className="mt-1.5 text-xs text-warning">
              Bloq Mayús está activado.
            </p>
          ) : null}
        </div>
        {message ? (
          <p id="sign-in-error" role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {message}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="btn-green-gradient inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-white"
        >
          {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {pending ? "Entrando…" : "Entrar"}
        </button>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Cuidamos la información de cada paciente. Si compartes este equipo, cierra sesión al terminar.
      </p>
      <div className="mt-6 space-y-2">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3">
          <p className="text-sm text-muted-foreground">¿Eres paciente?</p>
          <Link
            href="/portal/entrar"
            className="inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-info underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-info"
          >
            Ir al portal de clientes
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3">
          <p className="text-sm text-muted-foreground">¿Eres médico?</p>
          <Link
            href="/medico/entrar"
            className="inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-info underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-info"
          >
            Ir al portal de médicos
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </form>
  );
}
