"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/store/useStore";
import { apiUrl } from "@/app/lib/api";
import type { Lang } from "@/app/lib/types";

interface RegisterFormProps {
  lang: Lang;
  dict: {
    fullnamePlaceholder: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    submitButton: string;
    successMsg: string;
    failMsg: string;
  };
}

export default function RegisterForm({ lang, dict }: RegisterFormProps) {
  const router = useRouter();
  const setUser = useStore((state) => state.setUser);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const fullname = formData.get("fullname") as string;
    const email = formData.get("email") as string;
    const data = { fullname, email, password: formData.get("password") };

    try {
      const res = await fetch(apiUrl("/api/user/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(data),
      });

      const result = await res.json().catch(() => null);

      if (!res.ok) {
        setError(result?.msg || dict.failMsg);
        return;
      }

      setUser({
        fullname: result?.user?.fullname || result?.fullname || fullname,
        email: result?.user?.email || result?.email || email,
        role: result?.user?.role,
      });
      router.push(`/${lang}`);
      router.refresh();
    } catch {
      setError(
        lang === "tr"
          ? "Sunucuya ulaşılamadı. Birkaç saniye sonra tekrar deneyin."
          : "Could not reach the server. Please try again in a few seconds.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <p
          role="alert"
          className="uyari"
        >
          {error}
        </p>
      )}

      <div>
        <label
          className="etiket"
          htmlFor="fullname"
        >
          {lang === "tr" ? "Ad Soyad" : "Full Name"}
        </label>
        <input
          id="fullname"
          name="fullname"
          type="text"
          autoComplete="name"
          placeholder={dict.fullnamePlaceholder}
          required
          className="girdi"
        />
      </div>

      <div>
        <label
          className="etiket"
          htmlFor="email"
        >
          {lang === "tr" ? "E-posta" : "Email"}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder={dict.emailPlaceholder}
          required
          className="girdi"
        />
      </div>

      <div>
        <label
          className="etiket"
          htmlFor="password"
        >
          {lang === "tr" ? "Şifre" : "Password"}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          placeholder={dict.passwordPlaceholder}
          required
          className="girdi"
        />
      </div>

      {/* Sözleşme onayı ile KVKK aydınlatması ayrı tutulur: aydınlatma bir
          onay değil bilgilendirmedir ve bir kutuya bağlanmamalıdır. */}
      <div className="text-sm mt-4 space-y-2">
        <label className="flex items-start cursor-pointer">
          <input
            type="checkbox"
            name="terms"
            required
            className="mr-3 mt-1 size-4 shrink-0 accent-nar"
          />
          <span>
            <Link
              href={`/${lang}/uyelik-sozlesmesi`}
              target="_blank"
              className="alt-cizgi text-nar"
            >
              {lang === "tr" ? "Üyelik Sözleşmesi" : "Membership Terms"}
            </Link>
            {lang === "tr" ? "'ni okudum ve kabul ediyorum." : ": I have read and accept them."}
          </span>
        </label>
        <p className="text-soluk">
          {lang === "tr" ? "Kişisel verileriniz " : "Your personal data is processed as described in the "}
          <Link
            href={`/${lang}/kvkk-aydinlatma`}
            target="_blank"
            className="alt-cizgi text-nar"
          >
            {lang === "tr" ? "KVKK Aydınlatma Metni" : "Privacy Notice"}
          </Link>
          {lang === "tr" ? " kapsamında işlenir." : "."}
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary w-full"
      >
        {submitting
          ? lang === "tr"
            ? "Kayıt yapılıyor..."
            : "Signing up..."
          : dict.submitButton}
      </button>
    </form>
  );
}
