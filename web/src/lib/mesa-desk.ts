import type { CitaStatus } from "@/lib/access";
import { citaIsOpen } from "@/lib/cita-labels";

export const MESA_VISTAS = ["todas", "atencion", "resultado", "cerradas"] as const;
export type MesaVista = (typeof MESA_VISTAS)[number];

export function isMesaVista(value: string): value is MesaVista {
  return (MESA_VISTAS as readonly string[]).includes(value);
}

export function mesaNeedsAttention(row: { status: CitaStatus; file_count: number }): boolean {
  return row.status === "solicitada" || (row.status === "confirmada" && row.file_count === 0);
}

export function mesaMatchesVista(
  row: { status: CitaStatus; file_count: number },
  vista: MesaVista,
): boolean {
  if (vista === "todas") return true;
  if (vista === "atencion") return mesaNeedsAttention(row);
  if (vista === "resultado") return citaIsOpen(row.status) && row.file_count > 0;
  return !citaIsOpen(row.status);
}

export function mesaNextStepCopy(input: {
  status: CitaStatus;
  fileCount: number;
  canManageCita: boolean;
  canUpload: boolean;
}): { title: string; text: string } {
  const { status, fileCount, canManageCita, canUpload } = input;
  if (status === "solicitada") {
    return canManageCita
      ? {
          title: "Confirma la cita",
          text: "El paciente ya tiene hora. Confirma para poder adjuntar el resultado del estudio.",
        }
      : {
          title: "Espera la confirmación",
          text: "Esta cita todavía está solicitada. El resultado se adjunta cuando alguien con permiso la confirme.",
        };
  }
  if (status === "confirmada" && fileCount === 0) {
    return canUpload
      ? {
          title: "Adjunta el resultado",
          text: "Sube la imagen o el PDF del estudio. Después puedes marcar la cita como realizada.",
        }
      : {
          title: "Falta el resultado",
          text: "La cita está confirmada. Quien gestione este departamento puede adjuntar el archivo.",
        };
  }
  if (status === "confirmada" && fileCount > 0) {
    return canManageCita
      ? {
          title: "Cierra la cita",
          text: "El resultado ya está guardado. Marca la cita como realizada cuando el estudio haya terminado.",
        }
      : {
          title: "Resultado listo",
          text: "El archivo ya está en la ficha. Cerrar la cita requiere el permiso de gestionar citas.",
        };
  }
  if (status === "realizada" && fileCount === 0) {
    return canUpload
      ? {
          title: "Falta el archivo",
          text: "La cita ya está realizada. Todavía puedes adjuntar el resultado.",
        }
      : {
          title: "Cita realizada",
          text: "Esta cita ya se cerró. No hay un archivo de resultado en este momento.",
        };
  }
  if (status === "realizada") {
    return {
      title: "Estudio cerrado",
      text: "La cita está realizada y el resultado quedó en la ficha de la persona.",
    };
  }
  if (status === "cancelada") {
    return {
      title: "Cita cancelada",
      text: "Esta cita está cerrada. No se puede adjuntar un resultado.",
    };
  }
  return {
    title: "El paciente no asistió",
    text: "Esta cita está cerrada. No se puede adjuntar un resultado.",
  };
}
