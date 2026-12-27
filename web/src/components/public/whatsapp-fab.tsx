"use client";

import { MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { whatsAppHref } from "@/lib/public-whatsapp";

const PRESET = "Hola Ávila GPS, quisiera solicitar información sobre la atención médica integral.";

export function WhatsAppFab() {
  return (
    <motion.a
      href={whatsAppHref(PRESET)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contactar por WhatsApp, atención 24/7 (se abre en una pestaña nueva)"
      className="fixed right-4 bottom-4 z-40 flex min-h-14 items-center gap-3 rounded-full bg-[#0F7A33] px-4 text-white shadow-2xl shadow-[#0F7A33]/40 sm:right-6 sm:bottom-6 sm:px-5"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1, type: "spring", stiffness: 260, damping: 20 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
    >
      <span className="relative flex size-6 items-center justify-center">
        <span className="pub-ring absolute inset-0 rounded-full bg-[#6CC24A]" aria-hidden="true" />
        <MessageCircle className="relative size-6" aria-hidden="true" />
      </span>
      <span className="hidden text-sm font-medium sm:inline">WhatsApp 24/7</span>
    </motion.a>
  );
}
