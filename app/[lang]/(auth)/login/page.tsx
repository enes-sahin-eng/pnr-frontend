import { Metadata } from "next";
import { getDictionary } from "@/app/dictionaries/getDictionary";
import Link from "next/link";
import LoginForm from "../../../components/Login";

type Lang = "tr" | "en";

interface PageProps {
  params: Promise<{
    lang: Lang;
  }>;
}

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> => {
  const { lang } = await params;
  const dics = await getDictionary(lang);

  return {
    title: dics.home.auth?.login?.title || "Giriş Yap",
    robots: { index: false, follow: true },
  };
};

export default async function LoginPage({ params }: PageProps) {
  const { lang } = await params;
  const dics = await getDictionary(lang);

  const formDictionary = {
    emailPlaceholder:
      dics.home.auth?.login?.emailPlaceholder || "E-posta adresiniz",
    passwordPlaceholder:
      dics.home.auth?.login?.passwordPlaceholder || "Şifreniz",
    submitButton: dics.home.auth?.login?.submitButton || "Giriş Yap",
    failMsg:
      dics.home.auth?.login?.failMsg ||
      "Giriş yapılamadı, bilgileri kontrol edin.",
  };

  return (
    <main className="giris">
      <div className="giris-form">
        <h1 className="sayfa-baslik">{dics.home.auth?.login?.title || "Giriş Yap"}</h1>
        <p className="mt-3 mb-9 text-soluk">{lang === "tr" ? "Siparişlerini görmek ve talep göndermek için." : "To see your orders and send requests."}</p>
        <LoginForm lang={lang} dict={formDictionary} />
        <p className="mt-8">
          {lang === "tr" ? "Hesabın yok mu?" : "No account yet?"}{" "}
          <Link href={`/${lang}/register`} className="alt-cizgi font-semibold text-nar">{lang === "tr" ? "Kayıt ol" : "Sign up"}</Link>
        </p>
      </div>
      <div className="giris-foto" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/home/eller.webp" alt="" />
      </div>
    </main>
  );
}
