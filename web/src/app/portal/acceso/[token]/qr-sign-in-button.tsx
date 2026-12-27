"use client";

import { useActionState } from "react";
import { LoaderCircle } from "lucide-react";
import { qrSignIn } from "../../actions";

export function QrSignInButton({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(qrSignIn, null);

  return (
    <form action={formAction} aria-busy={pending} className="flex w-full flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      <button
        type="submit"
        disabled={pending}
        className="btn-green-gradient inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-medium text-white disabled:opacity-70"
      >
        {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
        {pending ? "Entrando…" : "Entrar a mi portal"}
      </button>
      <div aria-live="polite">
        {state?.error ? (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {state.error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
