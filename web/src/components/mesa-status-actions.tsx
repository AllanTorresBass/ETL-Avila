import { moveCitaAction } from "@/app/(reader)/citas/actions";
import type { CitaStatus } from "@/lib/access";

export interface MesaStatusActionsProps {
  citaId: string;
  status: CitaStatus;
  returnTo: string;
  fileCount: number;
}

function HiddenFields({ citaId, returnTo }: { citaId: string; returnTo: string }) {
  return (
    <>
      <input type="hidden" name="id" value={citaId} />
      <input type="hidden" name="return_to" value={returnTo} />
    </>
  );
}

function CloseAction({
  citaId,
  returnTo,
  status,
  label,
  confirmLabel,
  hint,
}: {
  citaId: string;
  returnTo: string;
  status: "cancelada" | "no_asistio";
  label: string;
  confirmLabel: string;
  hint: string;
}) {
  return (
    <details className="rounded-2xl border border-border bg-muted/30 px-4 py-3 [&:not([open])>:not(summary)]:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
        {label}
      </summary>
      <p className="mt-2 text-sm text-muted-foreground">{hint}</p>
      <form action={moveCitaAction} className="mt-3">
        <HiddenFields citaId={citaId} returnTo={returnTo} />
        <input type="hidden" name="status" value={status} />
        <button
          type="submit"
          className="inline-flex min-h-11 items-center rounded-full border border-danger/40 px-5 text-sm font-medium text-danger hover:bg-danger-soft"
        >
          {confirmLabel}
        </button>
      </form>
    </details>
  );
}

export function MesaStatusActions({ citaId, status, returnTo, fileCount }: MesaStatusActionsProps) {
  const doneIsPrimary = status === "confirmada" && fileCount > 0;
  return (
    <div className="space-y-4">
      {status === "solicitada" ? (
        <form action={moveCitaAction}>
          <HiddenFields citaId={citaId} returnTo={returnTo} />
          <input type="hidden" name="status" value="confirmada" />
          <button type="submit" className="btn-green-gradient inline-flex min-h-11 items-center rounded-full px-6 text-sm font-medium text-white">
            Confirmar cita
          </button>
        </form>
      ) : null}
      {status === "confirmada" ? (
        <form action={moveCitaAction} className="space-y-2">
          <HiddenFields citaId={citaId} returnTo={returnTo} />
          <input type="hidden" name="status" value="realizada" />
          <button
            type="submit"
            className={
              doneIsPrimary
                ? "btn-green-gradient inline-flex min-h-11 items-center rounded-full px-6 text-sm font-medium text-white"
                : "inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium text-brand hover:bg-secondary"
            }
          >
            Marcar realizada
          </button>
          {fileCount === 0 ? (
            <p className="text-xs text-muted-foreground">Puedes cerrarla ahora y adjuntar el resultado después.</p>
          ) : null}
        </form>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <CloseAction
          citaId={citaId}
          returnTo={returnTo}
          status="no_asistio"
          label="El paciente no asistió"
          confirmLabel="Sí, no asistió"
          hint="La cita se cierra y no se podrá adjuntar un resultado."
        />
        <CloseAction
          citaId={citaId}
          returnTo={returnTo}
          status="cancelada"
          label="Cancelar cita"
          confirmLabel="Sí, cancelar"
          hint="La cita se cierra. Esta acción no se puede deshacer desde el panel."
        />
      </div>
    </div>
  );
}
