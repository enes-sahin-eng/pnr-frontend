"use client";

import type { ReactNode } from "react";
import { contactLink } from "../lib/whatsapp";

/** Mağazaya WhatsApp'tan yazma bağlantısı. page: bulunulan sayfanın adresi de mesaja eklenir. */
export default function WhatsappLink({ text, page, className, children }: { text: string; page?: boolean; className?: string; children: ReactNode }) {
  return (
    <a
      href={contactLink(text)}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={(e) => {
        if (page) e.currentTarget.href = contactLink(`${text}\n${location.href}`);
      }}
    >
      {children}
    </a>
  );
}
