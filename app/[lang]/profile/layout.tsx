import type { Metadata } from "next";

// Hesap sayfası istemcide çalışır; başlığı ve arama ayarı buradan verilir.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "tr" ? "Hesabım" : "My account", robots: { index: false, follow: true } };
}

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
