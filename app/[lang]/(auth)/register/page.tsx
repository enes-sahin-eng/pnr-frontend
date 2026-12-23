import { Metadata } from "next";
import { getDictionary } from "@/app/dictionaries/getDictionary";
import Link from "next/link";
import RegisterForm from "../../../components/Register";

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
    title: dics.home.auth?.register?.title || "Kayıt Ol",
    robots: { index: false, follow: true },
  };
};

export default async function RegisterPage({ params }: PageProps) {
  const { lang } = await params;
  const dics = await getDictionary(lang);

  const formDictionary = {
    fullnamePlaceholder:
      dics.home.auth?.register?.fullnamePlaceholder || "İsminizi giriniz",
    emailPlaceholder:
      dics.home.auth?.register?.emailPlaceholder || "Emailinizi giriniz",
    passwordPlaceholder:
      dics.home.auth?.register?.passwordPlaceholder || "Şifrenizi girin lütfen",
    submitButton: dics.home.auth?.register?.submitButton || "Kayıt ol",
    successMsg:
      dics.home.auth?.register?.successMsg ||
      "Kayıt başarılı, ana sayfaya yönlendiriliyorsunuz.",
    failMsg:
      dics.home.auth?.register?.failMsg ||
      "Kayıt başarılı olamadı lütfen tekrar deneyin.",
  };

  return (
    <main className="giris">
      <div className="giris-form">
        <h1 className="sayfa-baslik">{dics.home.auth?.register?.title || "Kayıt ol"}</h1>
        <p className="mt-3 mb-9 text-soluk">{lang === "tr" ? "Tasarımını gönderebilmen için bir hesap yeter." : "One account is all you need to send your design."}</p>
        <RegisterForm lang={lang} dict={formDictionary} />
        <p className="mt-8">
          {lang === "tr" ? "Zaten hesabın var mı?" : "Already have an account?"}{" "}
          <Link href={`/${lang}/login`} className="alt-cizgi font-semibold text-nar">{lang === "tr" ? "Giriş yap" : "Sign in"}</Link>
        </p>
      </div>
      <div className="giris-foto" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/home/eller.webp" alt="" />
      </div>
    </main>
  );
}
