"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/store/useStore";
import { apiUrl } from "@/app/lib/api";
import { BUSINESS } from "@/app/lib/legal";
import type { Lang } from "@/app/lib/types";

interface LoginFormProps {
  lang: Lang;
  dict: {
    emailPlaceholder: string;
    passwordPlaceholder: string;
    submitButton: string;
    failMsg: string;
  };
}

export default function LoginForm({ lang, dict }: LoginFormProps) {
  const router = useRouter();
  const setUser = useStore((state) => state.setUser);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const data = { email, password: formData.get("password") };

    try {
      const res = await fetch(apiUrl("/api/user/login"), {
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
        fullname: result?.user?.fullname || email,
        email: result?.user?.email || email,
        role: result?.user?.role,
      });
      router.push(`/${lang}`);
      router.refresh();
    } catch {
      // Sunucuya hiç ulaşılamadı (backend uykuda / ağ hatası).
      // Eskiden bu durum sadece console'a yazılıyordu ve butona
      // basınca hiçbir şey olmuyormuş gibi görünüyordu.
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
          autoComplete="current-password"
          placeholder={dict.passwordPlaceholder}
          required
          className="girdi"
        />
      </div>

      <p className="text-soluk">
        {lang === "tr" ? "Şifreni mi unuttun? " : "Forgot your password? "}
        <a href={BUSINESS.phoneHref} className="alt-cizgi whitespace-nowrap text-nar">{lang === "tr" ? "Bizi ara" : "Call us"}</a>
      </p>

      <button
        type="submit"
        disabled={submitting}
        className="btn-primary w-full"
      >
        {submitting
          ? lang === "tr"
            ? "Giriş yapılıyor..."
            : "Signing in..."
          : dict.submitButton}
      </button>
    </form>
  );
}
