"use client";

import { MessageCircle } from "lucide-react";
import { useDemoData } from "@/lib/store/demo-store";

/**
 * Floating WhatsApp button shown on every public page. The number comes from
 * Admin → Payment Settings, so the team can change it without a deploy.
 */
export function WhatsappFloat() {
  const { paymentSettings } = useDemoData();
  const whatsapp = paymentSettings.whatsapp;
  const digits = whatsapp?.number?.replace(/[^0-9]/g, "") ?? "";

  if (!digits) return null;

  return (
    <a
      href={`https://wa.me/${digits}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with us on WhatsApp at ${whatsapp.number}`}
      title={`WhatsApp: ${whatsapp.number}`}
      className="fixed right-4 bottom-4 z-40 inline-flex size-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.7)] transition-transform hover:scale-105 sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="size-6" aria-hidden="true" />
    </a>
  );
}
