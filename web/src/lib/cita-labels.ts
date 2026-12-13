import type { CitaStatus } from "@/lib/access";

export const CITA_STATUS_LABELS: Record<CitaStatus, string> = {
  solicitada: "Solicitada",
  confirmada: "Confirmada",
  realizada: "Realizada",
  cancelada: "Cancelada",
  no_asistio: "No asistió",
};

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