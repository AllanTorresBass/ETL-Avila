"use client";

import { Stethoscope } from "lucide-react";
import { useState } from "react";
import { doctorInitials, doctorPhotoSrc } from "@/lib/public-content";

const MONOGRAM_TONES = [
  "from-[#033CA0] via-[#0A2A6B] to-[#071B47]",
  "from-[#0A2A6B] via-[#033CA0] to-[#0F7A33]",
  "from-[#0F7A33] via-[#033CA0] to-[#0A2A6B]",
] as const;

function toneFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return MONOGRAM_TONES[hash % MONOGRAM_TONES.length];
}

type DoctorAvatarProps = {
  name: string;
  photoId: string;
};

/** Photo when available; branded initials monogram when the doctor has no photo or the image fails to load. */
export function DoctorAvatar({ name, photoId }: DoctorAvatarProps) {
  const src = doctorPhotoSrc(photoId, 400);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && failedSrc !== src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={`Retrato de ${name}`}
        width={400}
        height={300}
        loading="lazy"
        ref={(image) => {
          // A server-rendered image can fail before React hydrates, so onError never fires for it.
          if (image?.complete && image.naturalWidth === 0) setFailedSrc(src);
        }}
        onError={() => setFailedSrc(src)}
        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={`${name}, fotografía no disponible`}
      className={`relative flex size-full items-center justify-center overflow-hidden bg-gradient-to-br ${toneFor(name)}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.35)_1px,transparent_0)] [background-size:18px_18px]"
      />
      <Stethoscope
        aria-hidden="true"
        className="absolute -right-4 -bottom-4 size-32 -rotate-12 text-white/10"
        strokeWidth={1.25}
      />
      <span
        aria-hidden="true"
        className="relative flex size-24 items-center justify-center rounded-full border border-white/25 bg-white/10 text-4xl font-light tracking-wide text-white shadow-lg backdrop-blur-sm transition-transform duration-500 group-hover:scale-105"
      >
        {doctorInitials(name)}
      </span>
    </div>
  );
}
