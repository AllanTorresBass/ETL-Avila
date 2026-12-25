import { Laptop } from "lucide-react";
import { closeOtherSessionsAction, closeSessionAction } from "@/app/(reader)/perfil/actions";
import { cardClass, dangerButton, secondaryButton } from "@/components/profile-ui";
import { formatDateTime } from "@/lib/format-metrics";
import type { SessionRow } from "@/lib/profile-data";

export function SessionList({ sessions }: { sessions: SessionRow[] }) {
  const others = sessions.filter((session) => !session.current).length;
  return (
    <section aria-labelledby="perfil-sesiones" className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="perfil-sesiones" className="text-lg font-semibold">
            Sesiones abiertas
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Dispositivos donde tu cuenta sigue abierta. Cierra los que no reconozcas.
          </p>
        </div>
        {others > 0 ? (
          <form action={closeOtherSessionsAction}>
            <button type="submit" className={dangerButton}>
              Cerrar las demás ({others})
            </button>
          </form>
        ) : null}
      </div>
      <ul className="mt-4 space-y-2">
        {sessions.map((session) => (
          <li
            key={session.id}
            className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-4 py-3"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-brand">
              <Laptop className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                Iniciada {formatDateTime(session.createdAt)}
                {session.current ? (
                  <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success">
                    Esta sesión
                  </span>
                ) : null}
              </p>
              <p className="text-xs text-muted-foreground">Vence {formatDateTime(session.expiresAt)}</p>
            </div>
            {session.current ? null : (
              <form action={closeSessionAction}>
                <input type="hidden" name="id" value={session.id} />
                <button type="submit" className={secondaryButton}>
                  Cerrar
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
