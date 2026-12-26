import type { CitaStatus } from "@/lib/access";

export const CITA_STATUS_LABELS: Record<CitaStatus, string> = {
  solicitada: "Solicitada",
  confirmada: "Confirmada",
  realizada: "Realizada",
  cancelada: "Cancelada",
  no_asistio: "No asistió",
};

/** Soft pill colors so status is readable at a glance on lists and headers. */
export const CITA_STATUS_TONES: Record<CitaStatus, string> = {
  solicitada: "bg-warning-soft text-warning",
  confirmada: "bg-brand/10 text-brand",
  realizada: "bg-success-soft text-success",
  cancelada: "bg-muted text-muted-foreground",
  no_asistio: "bg-danger-soft text-danger",
};

export function citaIsOpen(status: CitaStatus): boolean {
  return status === "solicitada" || status === "confirmada";
}

export const CITA_PLACE_LABELS = {
  hogar: "En el Hogar",
  consultorio: "En Consultorio",
} as const;

export type CitaPlace = keyof typeof CITA_PLACE_LABELS;

/** Subset of {@link CitaRow} safe for client UI (no server imports). */
export type CitaDayRow = {
  id: string;
  person_name: string;
  time_label: string;
  end_label: string;
  day_label?: string;
  place: CitaPlace;
  status: CitaStatus;
  exam_label: string | null;
};

export type CitaDayCounts = {
  active: number;
  confirmadas: number;
  solicitadas: number;
};