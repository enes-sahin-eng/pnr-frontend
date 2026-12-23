"use client";

/**
 * Kök layout'un kendisi çöktüğünde devreye girer ve kendi <html>/<body>
 * etiketlerini üretir. Bu noktada globals.css yüklenmemiş olabileceği için
 * Tailwind sınıfları yerine satır içi stil kullanılıyor — eski sürüm
 * Tailwind sınıflarına güveniyordu ve stilsiz bir sayfa çiziyordu.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="tr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          padding: "2rem",
          textAlign: "center",
          background: "#f9f6f0",
          color: "#1a1a1a",
          fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif",
        }}
      >
        <span style={{ fontSize: "3rem" }}>⚠️</span>
        <h1 style={{ color: "#8e0606", fontSize: "1.75rem", margin: 0 }}>
          Bir şeyler ters gitti
        </h1>
        <p style={{ color: "#555", maxWidth: "28rem", margin: 0 }}>
          Uygulama beklenmedik bir hatayla karşılaştı. Tekrar denemek çoğu
          zaman yeterli oluyor.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            marginTop: "0.5rem",
            padding: "0.75rem 2rem",
            borderRadius: "9999px",
            border: "none",
            background: "#8e0606",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Tekrar dene
        </button>
        {error.digest && (
          <p style={{ fontSize: "0.75rem", color: "#999", marginTop: "1rem" }}>
            Hata kodu: {error.digest}
          </p>
        )}
      </body>
    </html>
  );
}
