import { Check } from "lucide-react";
import type { CitaStatus } from "@/lib/access";
import { cn } from "@/lib/utils";

export interface MesaWorkflowProps {
  status: CitaStatus;
  fileCount: number;
  className?: string;
}

type StepState = "done" | "current" | "todo" | "stopped";

function stepsFor(status: CitaStatus, fileCount: number): { id: string; label: string; state: StepState }[] {
  if (status === "cancelada" || status === "no_asistio") {
    return [
      { id: "solicitada", label: "Solicitada", state: "done" },
      { id: "cierre", label: status === "cancelada" ? "Cancelada" : "No asistió", state: "stopped" },
    ];
  }
  const confirmed = status === "confirmada" || status === "realizada";
  const hasFile = fileCount > 0;
  const done = status === "realizada";
  return [
    { id: "solicitada", label: "Solicitada", state: confirmed ? "done" : "current" },
    { id: "confirmada", label: "Confirmada", state: confirmed ? "done" : "todo" },
    {
      id: "resultado",
      label: "Resultado",
      state: hasFile ? "done" : confirmed && !done ? "current" : "todo",
    },
    { id: "realizada", label: "Realizada", state: done ? "done" : hasFile && confirmed ? "current" : "todo" },
  ];
}

export function MesaWorkflow({ status, fileCount, className }: MesaWorkflowProps) {
  const steps = stepsFor(status, fileCount);
  return (
    <ol
      aria-label="Progreso de la cita"
      className={cn("grid gap-2 sm:grid-cols-4", steps.length === 2 ? "sm:grid-cols-2" : null, className)}
    >
      {steps.map((step, index) => {
        const current = step.state === "current";
        return (
          <li
            key={step.id}
            aria-current={current ? "step" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-2xl border px-3 py-3",
              step.state === "done" && "border-success/30 bg-success-soft/70",
              step.state === "current" && "border-brand/40 bg-brand/10",
              step.state === "todo" && "border-border bg-muted/40",
              step.state === "stopped" && "border-danger/30 bg-danger-soft",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                step.state === "done" && "bg-success text-white",
                step.state === "current" && "bg-brand text-white",
                step.state === "todo" && "bg-card text-muted-foreground",
                step.state === "stopped" && "bg-danger text-white",
              )}
            >
              {step.state === "done" ? <Check className="size-4" /> : index + 1}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">{step.label}</span>
              <span className="block text-xs text-muted-foreground">
                {step.state === "done"
                  ? "Listo"
                  : step.state === "current"
                    ? "Ahora"
                    : step.state === "stopped"
                      ? "Cerrada"
                      : "Pendiente"}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
