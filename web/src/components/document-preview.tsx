"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const STEP = 0.25;

function clampScale(value: number) {
  const stepped = Math.round(value / STEP) * STEP;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(stepped.toFixed(2))));
}

function clampOffset(
  x: number,
  y: number,
  scale: number,
  frame: DOMRect | undefined,
) {
  if (!frame || scale <= MIN_SCALE) return { x: 0, y: 0 };
  const maxX = (frame.width * (scale - 1)) / 2;
  const maxY = (frame.height * (scale - 1)) / 2;
  return {
    x: Math.min(maxX, Math.max(-maxX, x)),
    y: Math.min(maxY, Math.max(-maxY, y)),
  };
}

export function DocumentPreview({
  src,
  alt,
  fill = false,
  onError,
}: {
  src: string;
  alt: string;
  fill?: boolean;
  /** When set, a failed image is handed back instead of the built-in error message. */
  onError?: () => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const dragRef = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const scaleRef = useRef(1);
  const offsetRef = useRef({ x: 0, y: 0 });
  const [failed, setFailed] = useState(false);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const applyZoom = useCallback((nextRaw: number, origin?: { x: number; y: number }) => {
    const next = clampScale(nextRaw);
    const current = scaleRef.current;
    const currentOffset = offsetRef.current;
    if (next === current) return;
    const frame = frameRef.current?.getBoundingClientRect();
    let nextOffset = { x: 0, y: 0 };
    if (next > MIN_SCALE) {
      if (origin && frame) {
        const px = origin.x - frame.left - frame.width / 2;
        const py = origin.y - frame.top - frame.height / 2;
        nextOffset = {
          x: currentOffset.x + px * (current - next),
          y: currentOffset.y + py * (current - next),
        };
      } else {
        nextOffset = {
          x: currentOffset.x * (next / current),
          y: currentOffset.y * (next / current),
        };
      }
      nextOffset = clampOffset(nextOffset.x, nextOffset.y, next, frame);
    }
    scaleRef.current = next;
    offsetRef.current = nextOffset;
    setScale(next);
    setOffset(nextOffset);
  }, []);

  const reportFailure = useCallback(() => {
    if (onErrorRef.current) onErrorRef.current();
    else setFailed(true);
  }, []);

  useEffect(() => {
    scaleRef.current = 1;
    offsetRef.current = { x: 0, y: 0 };
    setFailed(false);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [src]);

  useEffect(() => {
    const image = imageRef.current;
    if (image?.complete && image.naturalWidth === 0) reportFailure();
  }, [src, reportFailure]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || failed) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const direction = event.deltaY < 0 ? STEP : -STEP;
      applyZoom(scaleRef.current + direction, { x: event.clientX, y: event.clientY });
    };
    frame.addEventListener("wheel", onWheel, { passive: false });
    return () => frame.removeEventListener("wheel", onWheel);
  }, [applyZoom, failed]);

  if (failed) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 bg-muted px-6 text-center text-sm text-muted-foreground">
        <p>No se pudo cargar la imagen</p>
        <p className="text-xs">El documento puede haber fallado en Blob o el enlace expiró.</p>
        <a href={src} className="text-xs text-brand underline" target="_blank" rel="noopener noreferrer">
          Abrir ruta de API
        </a>
      </div>
    );
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (scaleRef.current <= MIN_SCALE || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      px: event.clientX,
      py: event.clientY,
      ox: offsetRef.current.x,
      oy: offsetRef.current.y,
    };
    setDragging(true);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const frame = frameRef.current?.getBoundingClientRect();
    const next = clampOffset(
      drag.ox + event.clientX - drag.px,
      drag.oy + event.clientY - drag.py,
      scaleRef.current,
      frame,
    );
    offsetRef.current = next;
    setOffset(next);
  }

  function onPointerUp() {
    dragRef.current = null;
    setDragging(false);
  }

  function onDoubleClick(event: React.MouseEvent<HTMLDivElement>) {
    if (scaleRef.current > MIN_SCALE) applyZoom(MIN_SCALE);
    else applyZoom(2, { x: event.clientX, y: event.clientY });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      applyZoom(scaleRef.current + STEP);
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      applyZoom(scaleRef.current - STEP);
    } else if (event.key === "0") {
      event.preventDefault();
      applyZoom(MIN_SCALE);
    }
  }

  const percent = Math.round(scale * 100);

  return (
    <div className={fill ? "relative flex h-full min-h-0 w-full flex-col bg-muted" : "relative bg-muted"}>
      <div
        ref={frameRef}
        role="region"
        tabIndex={0}
        aria-label={`Vista del documento, ${percent}%`}
        className={
          fill
            ? "min-h-0 flex-1 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring"
            : "max-h-[80vh] overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring"
        }
        style={{
          cursor: scale > MIN_SCALE ? (dragging ? "grabbing" : "grab") : "zoom-in",
          touchAction: scale > MIN_SCALE ? "none" : "pan-y",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}
        onKeyDown={onKeyDown}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          draggable={false}
          className={
            fill
              ? "h-full w-full bg-muted object-contain select-none"
              : "max-h-[80vh] w-full bg-muted object-contain select-none"
          }
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: "center center",
          }}
          onError={reportFailure}
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-white/80 bg-white/95 px-1.5 py-1 text-hero shadow-sm backdrop-blur-md dark:border-white/25 dark:bg-hero/95 dark:text-hero-foreground dark:shadow-lg">
          <button
            type="button"
            aria-label="Alejar"
            disabled={scale <= MIN_SCALE}
            onClick={() => applyZoom(scale - STEP)}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full text-sm font-medium text-inherit outline-none hover:bg-hero/8 focus-visible:ring-2 focus-visible:ring-ring disabled:text-hero/35 dark:hover:bg-white/12 dark:disabled:text-white/45"
          >
            −
          </button>
          <span className="min-w-12 text-center text-xs font-medium tabular-nums">{percent}%</span>
          <button
            type="button"
            aria-label="Acercar"
            disabled={scale >= MAX_SCALE}
            onClick={() => applyZoom(scale + STEP)}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full text-sm font-medium text-inherit outline-none hover:bg-hero/8 focus-visible:ring-2 focus-visible:ring-ring disabled:text-hero/35 dark:hover:bg-white/12 dark:disabled:text-white/45"
          >
            +
          </button>
          <span aria-hidden="true" className="mx-1 h-4 w-px bg-hero/15 dark:bg-white/30" />
          <button
            type="button"
            aria-label="Ajustar"
            disabled={scale === MIN_SCALE}
            onClick={() => applyZoom(MIN_SCALE)}
            className="inline-flex min-h-9 items-center rounded-full px-3 text-xs font-medium text-brand outline-none hover:bg-hero/8 focus-visible:ring-2 focus-visible:ring-ring disabled:text-hero/35 dark:hover:bg-white/12 dark:disabled:text-white/45"
          >
            Ajustar
          </button>
        </div>
      </div>
    </div>
  );
}
