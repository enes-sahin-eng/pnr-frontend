# PNR Çanta & Aksesuar — Tasarım Atölyesi (Frontend)

Next.js 16 (App Router). Kullanıcılar tasarım atölyesinde çanta gövdesinin üstüne aksesuar yerleştirir
ve sipariş talebi gönderir. Ürün kataloğu IdeaSoft mağazasında da bulunduğu için ürün/kategori
sayfaları arama motorlarına kapalıdır (`noindex`); indekslenen yüz ana sayfa ve atölyedir.

## Yerelde çalıştırma

Önce backend'i başlatın (bkz. `../backend-karargah/README.md`, "Yerelde Çalıştırma"). Sonra:

```bash
npm install
npm run dev
```

Site: http://localhost:3000 · Yönetim paneli: http://localhost:3000/tr/admin

`.env.local` içindeki `NEXT_PUBLIC_API_URL` backend adresidir (yerelde `http://localhost:5000`).
Tarayıcı backend'e doğrudan gitmez: `/api/*` ve `/uploads/*` istekleri `next.config.ts`'deki
rewrite ile iletilir, böylece oturum çerezleri sitenin kendi alan adında kalır.

## Vercel

Depo Vercel'e bağlanınca ayar girmeden çalışır: atölye resimleri `public/workshop`, ürün listesi
`public/veri` içindedir. Domain bağlanana kadar site arama motorlarına kapalıdır; bağlanınca adres ve
arama ayarları kendiliğinden domaine döner.

- Giriş, üyelik ve yönetim paneli backend ister (`API_URL`). Paneldeki ürün değişiklikleri sitede
  görünsün diye `KATALOG=api` eklenir.
- `gh-pages` dalı GitHub'daki önizlemedir; Vercel onu derlemez (`vercel.json`).

## Önemli dosyalar

| Dosya | Ne işe yarar |
| :--- | :--- |
| `app/lib/legal.ts` | İşletme bilgileri ve KVKK / üyelik sözleşmesi metinleri (tek yerden) |
| `app/lib/processImage.ts` | Yönetim panelinde görseli küçültme ve beyaz fonu şeffaf yapma |
| `app/lib/authFetch.ts` | Oturum süresi dolunca otomatik yenileyen istek yardımcısı |
| `app/components/admin/*` | Yönetim paneli (sipariş talepleri, ürünler, kategoriler) |
| `proxy.ts` | Dil öneki olmayan adresleri `/tr/...`'ye yönlendirir |

> Not: `npm run dev` her sayfada 404 veriyorsa `.next/dev` klasörünü silip yeniden başlatın
> (bozulmuş geliştirme önbelleği).
