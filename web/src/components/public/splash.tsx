"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

const SPLASH_MS = 1500;

export function Splash() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setVisible(false), reduced ? 300 : SPLASH_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          role="status"
          aria-label="Cargando Ávila GPS"
          className="pub-dark fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A1F4D] text-white"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.6, ease: [0.76, 0, 0.24, 1] } }}
        >
          <div className="pub-dots absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative z-10 flex max-w-sm flex-col items-center px-6 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt=""
              width={578}
              height={215}
              className="mb-6 h-20 w-auto object-contain brightness-0 invert sm:h-24"
            />
            <svg viewBox="0 0 240 48" className="mb-5 h-14 w-64" aria-hidden="true">
              <path
                d="M0 24 H70 L82 8 L96 40 L110 16 L122 24 H240"
                fill="none"
                stroke="#6CC24A"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-ecg"
              />
            </svg>
            <p className="text-xs font-medium tracking-[0.3em] text-sky-200 uppercase">Cuidando tu bienestar</p>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
