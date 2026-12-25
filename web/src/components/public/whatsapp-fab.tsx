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
      aria-label="Contactar por WhatsApp"
      className="group fixed right-6 bottom-6 z-40 flex items-center gap-3 rounded-full bg-[#6CC24A] p-3.5 text-white shadow-2xl hover:shadow-[#6CC24A]/40 sm:px-5 sm:py-3.5"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1, type: "spring", stiffness: 260, damping: 20 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-[#6CC24A]/40" aria-hidden="true" />
      <MessageCircle className="relative size-6 fill-white text-[#6CC24A]" />
      <span className="relative hidden text-xs font-medium tracking-wider uppercase sm:inline-block">WhatsApp 24/7</span>
    </motion.a>
  );
}
