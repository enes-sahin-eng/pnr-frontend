import type { Metadata } from "next";

// Sepet sayfası istemcide çalışır; başlığı buradan verilir.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "tr" ? "Sepetim" : "My cart", robots: { index: false, follow: true } };
}

export default function CartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
