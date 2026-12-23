import type { Metadata } from "next";
import LegalPage from "@/app/components/LegalPage";
import { TERMS_SECTIONS } from "@/app/lib/legal";

export const metadata: Metadata = {
  title: "Üyelik Sözleşmesi",
  robots: { index: false, follow: true },
};

export default async function TermsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <LegalPage lang={lang} title="Üyelik Sözleşmesi" sections={TERMS_SECTIONS} />;
}
