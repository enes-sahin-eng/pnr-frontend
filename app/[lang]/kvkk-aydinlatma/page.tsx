import type { Metadata } from "next";
import LegalPage from "@/app/components/LegalPage";
import { KVKK_SECTIONS } from "@/app/lib/legal";

export const metadata: Metadata = {
  title: "KVKK Aydınlatma Metni",
  robots: { index: false, follow: true },
};

export default async function KvkkPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return (
    <LegalPage
      lang={lang}
      title="Kişisel Verilerin Korunması Aydınlatma Metni"
      sections={KVKK_SECTIONS}
    />
  );
}
