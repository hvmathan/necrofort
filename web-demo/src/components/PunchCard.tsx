// An IBM 80-column punch card for one fixed-form line, with IBM 029 Hollerith punches.
const ROWS = ["12", "11", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

const SPECIAL: Record<string, string[]> = {
  "&": ["12"],
  "-": ["11"],
  "/": ["0", "1"],
  ".": ["12", "8", "3"],
  "<": ["12", "8", "4"],
  "(": ["12", "8", "5"],
  "+": ["12", "8", "6"],
  "|": ["12", "8", "7"],
  "!": ["11", "8", "2"],
  $: ["11", "8", "3"],
  "*": ["11", "8", "4"],
  ")": ["11", "8", "5"],
  ";": ["11", "8", "6"],
  ",": ["0", "8", "3"],
  "%": ["0", "8", "4"],
  _: ["0", "8", "5"],
  ">": ["0", "8", "6"],
  "?": ["0", "8", "7"],
  ":": ["8", "2"],
  "#": ["8", "3"],
  "@": ["8", "4"],
  "'": ["8", "5"],
  "=": ["8", "6"],
  '"': ["8", "7"],
};

export function hollerith(ch: string): string[] {
  const c = ch.toUpperCase();
  if (c === " " || c === "") return [];
  if (c >= "0" && c <= "9") return [c];
  const code = c.charCodeAt(0);
  if (c >= "A" && c <= "I") return ["12", String(code - 64)];
  if (c >= "J" && c <= "R") return ["11", String(code - 73)];
  if (c >= "S" && c <= "Z") return ["0", String(code - 81)];
  return SPECIAL[c] ?? ["12", "11", "0"]; // unmappable: a "lace" punch
}

export function PunchCard({ line, lineNo }: { line: string; lineNo: number | null }) {
  const W = 820;
  const H = 360;
  const x0 = 26;
  const colW = (W - x0 - 14) / 80;
  const y0 = 46;
  const rowH = (H - y0 - 14) / 12;
  const text = line.padEnd(80).slice(0, 80);
  const lower = /[a-z]/.test(line);

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full drop-shadow-[0_10px_20px_rgb(0_0_0/0.6)]" role="img" aria-label={`Punch card for line ${lineNo ?? ""}: ${line.trim()}`}>
        <defs>
          <linearGradient id="card" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#efe2bd" />
            <stop offset="1" stopColor="#d9c799" />
          </linearGradient>
          <pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="transparent" />
            <circle cx="1" cy="2" r="0.5" fill="rgb(120 90 40 / 0.12)" />
            <circle cx="4" cy="5" r="0.4" fill="rgb(120 90 40 / 0.1)" />
          </pattern>
        </defs>
        <path d={`M28 0 H${W} V${H} H0 V28 Z`} fill="url(#card)" />
        <path d={`M28 0 H${W} V${H} H0 V28 Z`} fill="url(#grain)" />
        {/* column zones */}
        <rect x={x0} y={y0 - 6} width={colW * 5} height={H - y0} fill="rgb(255 179 71 / 0.18)" />
        <rect x={x0 + colW * 5} y={y0 - 6} width={colW} height={H - y0} fill="rgb(177 140 255 / 0.22)" />
        <rect x={x0 + colW * 72} y={y0 - 6} width={colW * 8} height={H - y0} fill="rgb(255 93 108 / 0.16)" />
        <text x={x0 + colW * 2.5} y={y0 - 10} textAnchor="middle" fontSize={8} fill="#7a5a20" fontFamily="monospace">
          LABEL
        </text>
        <text x={x0 + colW * 39} y={y0 - 10} textAnchor="middle" fontSize={8} fill="#7a5a20" fontFamily="monospace">
          FORTRAN STATEMENT · COLUMNS 7–72
        </text>
        <text x={x0 + colW * 76} y={y0 - 10} textAnchor="middle" fontSize={8} fill="#9a3040" fontFamily="monospace">
          IGNORED
        </text>
        {/* interpreter print along the top edge */}
        {Array.from(text).map((ch, c) => (
          <text key={`p${c}`} x={x0 + colW * (c + 0.5)} y={16} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#2a1d08" fontFamily="monospace">
            {ch.toUpperCase()}
          </text>
        ))}
        {/* printed digits */}
        {ROWS.slice(2).map((r, ri) =>
          Array.from({ length: 80 }, (_, c) => (
            <text key={`d${r}${c}`} x={x0 + colW * (c + 0.5)} y={y0 + rowH * (ri + 2) + rowH * 0.62} textAnchor="middle" fontSize={6.5} fill="rgb(120 80 30 / 0.55)" fontFamily="monospace">
              {r}
            </text>
          )),
        )}
        {/* column numbers */}
        {[1, 6, 7, 10, 20, 30, 40, 50, 60, 70, 72, 73, 80].map((c) => (
          <text key={`n${c}`} x={x0 + colW * (c - 0.5)} y={H - 4} textAnchor="middle" fontSize={6.5} fill="#7a5a20" fontFamily="monospace">
            {c}
          </text>
        ))}
        {/* punches */}
        {Array.from(text).map((ch, c) =>
          hollerith(ch).map((r) => {
            const ri = ROWS.indexOf(r as (typeof ROWS)[number]);
            return (
              <rect
                key={`h${c}${r}`}
                x={x0 + colW * c + colW * 0.2}
                y={y0 + rowH * ri + rowH * 0.18}
                width={colW * 0.6}
                height={rowH * 0.64}
                rx={0.8}
                fill="#06070b"
              />
            );
          }),
        )}
      </svg>
      <figcaption className="mt-1.5 flex flex-wrap justify-between gap-2 text-[11px] text-bone-500">
        <span>
          IBM 80-column card, 029 keypunch code{lineNo ? ` · line ${lineNo}` : ""}. One card per line: that is why F77 code must fit in columns 7–72.
        </span>
        {lower && <span className="text-ember-300">Lowercase shown as uppercase: card punches had no lowercase.</span>}
      </figcaption>
    </figure>
  );
}
