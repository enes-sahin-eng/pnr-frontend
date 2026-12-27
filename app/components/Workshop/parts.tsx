"use client";

import type { ReactNode, SyntheticEvent } from "react";
import { backupOf } from "@/app/workshop/photoStudio";

/** Küçük resim dış depodan gelmezse sitedeki yedeğine geçer (bir kez). */
export const toBackup = (e: SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  const local = backupOf(img.getAttribute("src") ?? "");
  if (local) img.src = local;
};

/** Yanıp sönen ok: aşağı bakan liste açar, yana bakan öbür parçaya geçirir. */
export function Arrow({ to }: { to: "asagi" | "yana" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="ok">
      <path d={to === "asagi" ? "m5 9 7 7 7-7" : "m9 5 7 7-7 7"} />
    </svg>
  );
}

export function Check() {
  return (
    <span aria-hidden className="secili">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="m5 12.5 4.6 4.6L19 7.5" />
      </svg>
    </span>
  );
}

/** Resimli seçim kutusu: resim, ad, altında kısa bilgi; seçiliyse köşesinde onay işareti. */
export function PickCard({
  on,
  onPick,
  image,
  name,
  info,
  lazy,
}: {
  on: boolean;
  onPick: () => void;
  image: ReactNode | string;
  name: string;
  info?: ReactNode;
  lazy?: boolean;
}) {
  return (
    <button type="button" aria-pressed={on} onClick={onPick} className="kart">
      <span className="kart-resim">
        {typeof image === "string" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} onError={toBackup} alt="" loading={lazy ? "lazy" : undefined} />
        ) : (
          image
        )}
      </span>
      <span className="kart-ad">{name}</span>
      {info != null && <span className="kart-bilgi">{info}</span>}
      {on && <Check />}
    </button>
  );
}

/** "İstemiyorum" kutusunun resmi. */
export function NoneMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-14 text-soluk" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m6 18 12-12" />
    </svg>
  );
}
