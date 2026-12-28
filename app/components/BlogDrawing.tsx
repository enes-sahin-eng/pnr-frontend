import type { DrawingId } from "../lib/blog";

/** Numaralı işaret; açıklaması çizimin altındaki listededir (çizimde yazı yok, iki dilde de aynı). */
function Mark({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={17} fill="var(--color-nar)" />
      <text x={x} y={y + 6.5} textAnchor="middle" fontSize={19} fontWeight={600} fill="var(--color-kagit)">{n}</text>
    </g>
  );
}

const KNIT = "var(--color-pudra)";
const INK = "var(--color-koyu)";
const RED = "var(--color-nar)";
const line = { fill: "none", stroke: INK, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const lead = { ...line, stroke: RED, strokeWidth: 1.75 };

function Base() {
  return (
    <>
      <path d="M150 50 L172 276 Q175 300 200 300 L400 300 Q425 300 428 276 L450 50" {...line} stroke={KNIT} strokeWidth={26} />
      <path d="M150 50 L172 276 Q175 300 200 300 L400 300 Q425 300 428 276 L450 50" {...line} strokeWidth={2} strokeDasharray="2 9" />
      <path d="M204 276 H396" {...line} strokeWidth={11} />
      <path d="M173 52 L193 246 Q195 260 210 260 L390 260 Q405 260 407 246 L427 52" {...line} stroke={RED} strokeWidth={3.5} />
      <path d="M137 150 H80 M392 276 L512 238 M415 150 H512" {...lead} />
      <Mark x={62} y={150} n={1} /><Mark x={530} y={233} n={2} /><Mark x={530} y={150} n={3} />
    </>
  );
}

function Lining() {
  return (
    <>
      <path d="M28 40 H292 V322 H28 Z" fill="var(--color-sut)" stroke="var(--color-cizgi)" strokeWidth={2} />
      <path d="M78 98 H242 L232 276 Q231 284 223 284 H97 Q89 284 88 276 Z" fill={KNIT} stroke={INK} strokeWidth={2.5} />
      <path d="M61 64 H259 L247 292 Q246 301 237 301 H83 Q74 301 73 292 Z" {...line} stroke={RED} strokeDasharray="9 7" />
      <path d="M340 190 H372 M362 179 L374 190 L362 201" {...line} />
      <path d="M414 112 L428 300 Q429 310 440 310 H542 Q553 310 554 300 L568 112 Z" fill={KNIT} stroke={INK} strokeWidth={2.5} />
      <path d="M440 122 V44 H542 V122" fill="var(--color-sut)" stroke={RED} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M432 44 H550 V66 H432 Z" fill="var(--color-kagit)" stroke={RED} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M440 122 L450 290 H532 L542 122" {...line} stroke={RED} strokeWidth={2} strokeDasharray="6 7" />
      <Mark x={160} y={190} n={1} /><Mark x={259} y={182} n={2} /><Mark x={574} y={55} n={3} />
    </>
  );
}

function Frame() {
  const top = Array.from({ length: 13 }, (_, i) => 186 + i * 19);
  const side = [104, 123, 142];
  return (
    <>
      <path d="M166 80 H434 L434 182 Q476 210 470 262 Q466 322 410 322 H190 Q134 322 130 262 Q124 210 166 182 Z" fill={KNIT} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M176 166 V94 Q176 80 190 80 H410 Q424 80 424 94 V166" {...line} strokeLinecap="butt" strokeWidth={30} stroke="var(--color-brand-champagne)" />
      <path d="M161 166 V94 Q161 65 190 65 H410 Q439 65 439 94 V166 H409 V95 H191 V166 Z" {...line} strokeWidth={2} />
      {top.map((x) => <circle key={x} cx={x} cy={87} r={3.2} fill={INK} />)}
      {side.map((y) => <g key={y} fill={INK}><circle cx={184} cy={y} r={3.2} /><circle cx={416} cy={y} r={3.2} /></g>)}
      <path d="M300 87 H414 M416 104 V142" {...line} stroke={RED} strokeWidth={4} strokeDasharray="13 6" />
      <circle cx={291} cy={52} r={10} fill="var(--color-brand-champagne)" stroke={INK} strokeWidth={2} />
      <circle cx={309} cy={46} r={10} fill="var(--color-brand-champagne)" stroke={INK} strokeWidth={2} />
      <path d="M300 98 V190" {...lead} strokeDasharray="6 6" />
      <path d="M176 168 V196" {...line} stroke={RED} strokeWidth={5} />
      <path d="M168 186 L92 186 M426 122 H502" {...lead} />
      <Mark x={300} y={208} n={1} /><Mark x={74} y={186} n={2} /><Mark x={520} y={122} n={3} />
    </>
  );
}

function Handle() {
  return (
    <>
      <path d="M222 176 V112 Q222 26 300 26 Q378 26 378 112 V176" {...line} stroke="#9c5a2e" strokeWidth={13} />
      <path d="M130 130 H470 L448 306 Q446 322 430 322 H170 Q154 322 152 306 Z" fill={KNIT} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      {[222, 378].map((x) => (
        <g key={x}>
          <path d={`M${x - 15} 122 H${x + 15} V196 Q${x + 15} 214 ${x} 214 Q${x - 15} 214 ${x - 15} 196 Z`} fill="#9c5a2e" stroke={INK} strokeWidth={2} />
          <path d={`M${x - 8} 144 V194 M${x + 8} 144 V194`} {...line} stroke="var(--color-kagit)" strokeDasharray="6 6" />
        </g>
      ))}
      <path d="M144 240 H205 M144 232 V248 M205 232 V248 M395 240 H456 M395 232 V248 M456 232 V248" {...lead} strokeWidth={2.5} />
      <path d="M239 278 H361 M239 270 V286 M361 270 V286" {...lead} strokeWidth={2.5} />
      <path d="M396 170 L510 146" {...lead} />
      <Mark x={174} y={270} n={1} /><Mark x={426} y={270} n={1} /><Mark x={300} y={246} n={2} /><Mark x={528} y={142} n={3} />
    </>
  );
}

const DRAWINGS: Record<DrawingId, () => React.ReactNode> = { taban: Base, astar: Lining, burs: Frame, kulp: Handle };

export default function BlogDrawing({ id, alt, legend }: { id: DrawingId; alt: string; legend: string[] }) {
  const Art = DRAWINGS[id];
  return (
    <figure className="yazi-cizim">
      <svg viewBox="0 0 600 345" role="img" aria-label={alt}><Art /></svg>
      <figcaption>
        <ol>{legend.map((t) => <li key={t}>{t}</li>)}</ol>
      </figcaption>
    </figure>
  );
}
