"use client";

import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { DoctorAvatar } from "@/components/public/doctor-avatar";
import { DOCTOR_PHOTO_ERRORS, DOCTOR_PHOTO_MAX_BYTES } from "@/lib/doctor-photo-rules";

type DoctorPhotoFieldProps = {
  name: string;
  photoId: string;
  onChange: (photoId: string) => void;
};

export function DoctorPhotoField({ name, photoId, onChange }: DoctorPhotoFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    if (file.size > DOCTOR_PHOTO_MAX_BYTES) {
      setError(DOCTOR_PHOTO_ERRORS.peso);
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.set("foto", file);
      const response = await fetch("/api/contenido/foto", { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        setError(DOCTOR_PHOTO_ERRORS[data.error ?? ""] ?? "No se pudo subir la foto. Inténtalo de nuevo.");
        return;
      }
      onChange(data.url);
    } catch {
      setError("No se pudo subir la foto. Revisa tu conexión.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted">
        <DoctorAvatar name={name || "Médico"} photoId={photoId} />
      </div>
      <div className="min-w-0 space-y-2">
        <p className="text-xs font-medium text-muted-foreground">Foto del médico</p>
        <div className="flex flex-wrap gap-2">
          <label
            htmlFor={inputId}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-medium has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-3.5" aria-hidden="true" />}
            {busy ? "Subiendo…" : photoId ? "Cambiar foto" : "Subir foto"}
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file);
              }}
            />
          </label>
          {photoId ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError("");
                onChange("");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs text-danger disabled:opacity-60"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Quitar foto
            </button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          JPG, PNG o WebP, hasta 3 MB. Sin foto, el sitio muestra las iniciales. Guarda el borrador para conservar el cambio.
        </p>
        <p role="status" aria-live="polite" className="min-h-4 text-xs text-danger">
          {error}
        </p>
      </div>
    </div>
  );
}
