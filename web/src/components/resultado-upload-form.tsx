"use client";

import { useId, useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { RESULTADO_MAX_BYTES } from "@/lib/estudio-resultado-rules";
import { cn } from "@/lib/utils";

const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
const ACCEPT_TYPES = new Set(ACCEPT.split(","));

export interface ResultadoUploadFormProps {
  citaId: string;
  action: (formData: FormData) => Promise<void>;
  submitLabel?: string;
  compact?: boolean;
  fileId?: string;
  emphasis?: "primary" | "secondary";
}

function formatBytes(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function clientProblem(file: File): string | null {
  if (file.size === 0) return "Elige un archivo.";
  if (file.size > RESULTADO_MAX_BYTES) return "El archivo pesa más de 10 MB.";
  if (file.type && !ACCEPT_TYPES.has(file.type)) return "Usa una imagen JPEG, PNG o WebP, o un PDF.";
  return null;
}

export function ResultadoUploadForm({
  citaId,
  action,
  submitLabel = "Guardar resultado",
  compact = false,
  fileId,
  emphasis = "primary",
}: ResultadoUploadFormProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function takeFile(next: File | undefined) {
    setProblem(null);
    if (!next) {
      setFile(null);
      return;
    }
    const issue = clientProblem(next);
    if (issue) {
      setFile(null);
      setProblem(issue);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setFile(next);
    if (inputRef.current) {
      const transfer = new DataTransfer();
      transfer.items.add(next);
      inputRef.current.files = transfer.files;
    }
  }

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="cita_id" value={citaId} />
      {fileId ? <input type="hidden" name="file_id" value={fileId} /> : null}
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        name="archivo"
        required
        accept={ACCEPT}
        className="sr-only"
        onChange={(event) => takeFile(event.target.files?.[0])}
      />
      <label
        htmlFor={inputId}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          takeFile(event.dataTransfer.files[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 text-center transition",
          compact ? "min-h-24 py-4" : "min-h-40 py-8",
          dragging ? "border-brand bg-brand/10" : "border-border bg-muted/40 hover:border-brand/50 hover:bg-muted/70",
        )}
      >
        <FileUp aria-hidden="true" className="size-6 text-brand" />
        <span className="mt-2 text-sm font-medium text-foreground">
          {file ? file.name : compact ? "Elige el archivo de reemplazo" : "Arrastra el resultado o haz clic para elegirlo"}
        </span>
        <span className="mt-1 text-xs text-muted-foreground">
          {file ? formatBytes(file.size) : "JPEG, PNG, WebP o PDF · máximo 10 MB"}
        </span>
      </label>
      {problem ? (
        <p role="alert" className="text-sm text-danger">
          {problem}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={!file}
        className={
          emphasis === "primary"
            ? "btn-green-gradient justify-self-start rounded-full px-5 py-2.5 text-xs font-medium text-white disabled:opacity-60"
            : "inline-flex min-h-11 justify-self-start items-center rounded-full border border-border px-5 text-sm font-medium text-brand hover:bg-secondary disabled:opacity-60"
        }
      >
        {submitLabel}
      </button>
    </form>
  );
}
