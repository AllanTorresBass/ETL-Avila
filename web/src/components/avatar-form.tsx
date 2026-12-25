"use client";

import { useRef, useState } from "react";
import { removeAvatar, uploadAvatar } from "@/app/(reader)/perfil/actions";
import { UserAvatar } from "@/components/user-avatar";
import { dangerButton, primaryButton, secondaryButton } from "@/components/profile-ui";
import { AVATAR_MAX_BYTES } from "@/lib/avatar-rules";

const ACCEPT = "image/jpeg,image/png,image/webp";

export function AvatarForm({ src, initials }: { src: string | null; initials: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setProblem(null);
    if (!file) return;
    if (!ACCEPT.split(",").includes(file.type)) {
      setProblem("Usa una imagen JPG, PNG o WebP.");
      event.target.value = "";
      return;
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setProblem("La foto pesa más de 2 MB. Elige una más liviana.");
      event.target.value = "";
      return;
    }
    setPreview(URL.createObjectURL(file));
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <UserAvatar
        src={preview ?? src}
        initials={initials}
        className="size-20 text-2xl sm:size-24 sm:text-3xl"
      />
      <form action={uploadAvatar} className="flex flex-wrap items-center gap-2">
        <input
          ref={input}
          id="avatar-file"
          name="avatar"
          type="file"
          accept={ACCEPT}
          onChange={onChange}
          className="sr-only"
          aria-describedby="avatar-help"
        />
        <label htmlFor="avatar-file" className={`${secondaryButton} cursor-pointer has-[:focus-visible]:ring-2`}>
          {src || preview ? "Cambiar foto" : "Subir foto"}
        </label>
        {preview ? (
          <button type="submit" className={primaryButton}>
            Guardar foto
          </button>
        ) : null}
      </form>
      {src && !preview ? (
        <form action={removeAvatar}>
          <button type="submit" className={dangerButton}>
            Quitar foto
          </button>
        </form>
      ) : null}
      <p id="avatar-help" className="max-w-52 text-xs text-muted-foreground">
        JPG, PNG o WebP de hasta 2 MB.
      </p>
      {problem ? (
        <p role="alert" className="max-w-52 text-xs text-danger">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
