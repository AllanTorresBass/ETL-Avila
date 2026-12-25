"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

export function Splash() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 2200);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A1F4D] text-white"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] } }}
        >
          <div className="relative z-10 flex max-w-sm flex-col items-center px-6 text-center">
            {/* Production splash uses the host PNG, not next/image. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Ávila GPS Logo"
              className="mb-8 h-20 object-contain drop-shadow-[0_10px_20px_rgba(255,255,255,0.15)] sm:h-24"
            />
            <div className="relative mb-6 h-16 w-64">
              <svg viewBox="0 0 240 48" className="h-full w-full" aria-hidden="true">
                <path
                  d="M0 24 H70 L82 8 L96 40 L110 16 L122 24 H240"
                  fill="none"
                  stroke="#6CC24A"
                  strokeWidth="2.5"
                  className="animate-ecg"
                />
              </svg>
            </div>
            <p className="mb-4 text-sm font-light tracking-widest text-sky-200/80 uppercase">Cargando tu bienestar...</p>
            <div className="h-1 w-48 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-full origin-left animate-[public-ecg_2s_linear] bg-[#6CC24A]" />
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
