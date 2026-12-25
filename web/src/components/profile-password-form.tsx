"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { changePassword } from "@/app/(reader)/perfil/actions";
import { cardClass, fieldClass, primaryButton } from "@/components/profile-ui";
import { PASSWORD_MAX, PASSWORD_MIN, passwordStrength } from "@/lib/profile-rules";
import { cn } from "@/lib/utils";

const BAR_COLORS = ["bg-danger", "bg-warning", "bg-info", "bg-success"] as const;

export function PasswordForm() {
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false);
  const strength = passwordStrength(next);
  const mismatch = confirm.length > 0 && confirm !== next;
  const type = visible ? "text" : "password";

  return (
    <section aria-labelledby="perfil-clave" className={cardClass}>
      <h2 id="perfil-clave" className="text-lg font-semibold">
        Cambiar contraseña
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Al cambiarla, cerramos tu sesión en los demás dispositivos. Esta se mantiene abierta.
      </p>
      <form action={changePassword} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium sm:col-span-2">
          Contraseña actual
          <input
            name="current_password"
            type={type}
            required
            maxLength={PASSWORD_MAX}
            autoComplete="current-password"
            className={fieldClass}
          />
        </label>
        <div>
          <label className="block text-sm font-medium">
            Nueva contraseña
            <input
              name="new_password"
              type={type}
              required
              minLength={PASSWORD_MIN}
              maxLength={PASSWORD_MAX}
              autoComplete="new-password"
              value={next}
              onChange={(event) => setNext(event.target.value)}
              aria-describedby="clave-ayuda"
              className={fieldClass}
            />
          </label>
          <div id="clave-ayuda" className="mt-2">
            <div className="flex gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((index) => (
                <span
                  key={index}
                  className={cn(
                    "h-1.5 flex-1 rounded-full bg-muted",
                    next && index <= strength.score && BAR_COLORS[strength.score],
                  )}
                />
              ))}
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground" aria-live="polite">
              {next ? `Seguridad: ${strength.label}. ` : ""}
              Mínimo {PASSWORD_MIN} caracteres; mezcla letras, números y símbolos.
            </p>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium">
            Repite la nueva contraseña
            <input
              name="confirm_password"
              type={type}
              required
              maxLength={PASSWORD_MAX}
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              aria-invalid={mismatch}
              className={cn(fieldClass, mismatch && "border-danger")}
            />
          </label>
          {mismatch ? (
            <p role="alert" className="mt-1.5 text-xs text-danger">
              Las contraseñas no coinciden.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" className={primaryButton}>
            Cambiar contraseña
          </button>
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-pressed={visible}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            {visible ? "Ocultar contraseñas" : "Mostrar contraseñas"}
          </button>
        </div>
      </form>
    </section>
  );
}
