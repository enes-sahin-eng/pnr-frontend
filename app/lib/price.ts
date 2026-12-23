/** Tam liralar kuruşsuz, kuruşlular iki haneyle yazılır: "120 TL", "165,60 TL". */
export const formatPrice = (n: number) =>
  `${n.toLocaleString("tr-TR", { minimumFractionDigits: Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 })} TL`;
