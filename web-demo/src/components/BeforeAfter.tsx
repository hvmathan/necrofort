import type { ReactNode } from "react";
import type { RunLog } from "../types";

/** Compact "Before (F77) vs. After (Rust + WASM)" banner for readers who don't know Fortran. */
export function BeforeAfter({ log }: { log: RunLog }) {
  const cases = log.parity?.total_cases ?? 0;
  const bit = log.parity?.bit_identical.find((b) => b.test.startsWith("umat"));
  const bitPct = bit && bit.total ? Math.round((bit.identical / bit.total) * 100) : null;
  const wasm = log.gate_runs
    .at(-1)
    ?.checks.find((c) => c.check === "wasm_pack")?.metrics as { wasm_bytes?: number } | undefined;
  const wasmBytes = wasm?.wasm_bytes ?? null;
  // Same unit as the WASM stat tile (KiB), with the exact byte count alongside.
  const wasmKb = wasmBytes ? (wasmBytes / 1024).toFixed(1) : null;

  return (
    <section className="grid gap-3 md:grid-cols-[1fr_auto_1fr]" aria-label="Before and after the resurrection">
      <Side
        tone="before"
        icon="🪦"
        title="Before"
        subtitle="1978 Fortran 77 (BioUMAT UMAT)"
        items={[
          <>Punch-card fixed columns: code must sit in <b>cols 7–72</b></>,
          <>Won't compile alone: needs Abaqus' missing <code>ABA_PARAM.INC</code></>,
          <><code>GO TO 80</code> / <code>GO TO 90</code> jumps drive the Jacobian loop</>,
          <>Mutates the input <code>DFGRD1</code> in place, then restores it</>,
          <>Out-of-bounds writes when <code>N &lt; 4</code></>,
          <>Trapped inside the Abaqus solver (CLI only)</>,
        ]}
      />
      <div className="hidden items-center justify-center md:flex" aria-hidden>
        <div className="flex flex-col items-center gap-1 text-ecto-400">
          <span className="text-2xl drop-shadow-[0_0_10px_rgb(111_240_154/0.6)]">⚡</span>
          <span className="text-[10px] font-semibold tracking-[0.2em] text-bone-500 uppercase">risen</span>
          <span className="text-xl">→</span>
        </div>
      </div>
      <Side
        tone="after"
        icon="🧟"
        title="After"
        subtitle="2026 Safe Rust + WebAssembly"
        items={[
          <><code>#![forbid(unsafe_code)]</code> across the library</>,
          <>Explicit <code>&amp;mut UmatState</code> struct, no hidden aliasing</>,
          <>Structured <code>for</code> loops replace both <code>GO TO</code>s</>,
          <>Bounds-checked: bad sizes return a <code>Result</code> error</>,
          <>
            <b>{cases.toLocaleString()}</b> proptest parity checks vs. <code>gfortran</code>
            {bitPct !== null && <> · <b>{bitPct}%</b> bit-identical (native)</>}
          </>,
          <>
            {wasmKb ? <><b>{wasmKb} KB</b> ({wasmBytes?.toLocaleString()} bytes)</> : "Small"} <code>.wasm</code> running live in Chrome at <b>~10 µs/call</b>
          </>,
        ]}
      />
    </section>
  );
}

function Side({
  tone,
  icon,
  title,
  subtitle,
  items,
}: {
  tone: "before" | "after";
  icon: string;
  title: string;
  subtitle: string;
  items: ReactNode[];
}) {
  const before = tone === "before";
  return (
    <div
      className={`panel px-4 py-3 ${before ? "border-blood-400/30 bg-blood-900/10" : "border-ecto-500/40 bg-ecto-900/20 shadow-[0_0_30px_-12px_rgb(52_217_120/0.5)]"}`}
    >
      <div className="mb-2 flex items-baseline gap-2">
        <span className="text-lg">{icon}</span>
        <h2 className={`text-sm font-bold tracking-[0.18em] uppercase ${before ? "text-blood-300" : "text-ecto-300"}`}>{title}</h2>
        <span className="text-xs text-bone-500">{subtitle}</span>
      </div>
      <ul className="grid gap-x-4 gap-y-1 text-[12.5px] text-bone-300 lg:grid-cols-2 [&_code]:font-mono [&_code]:text-[11.5px] [&_code]:text-bone-50 [&_b]:text-bone-50">
        {items.map((it, i) => (
          <li key={i} className="flex gap-1.5">
            <span className={before ? "text-blood-400" : "text-ecto-400"}>{before ? "✗" : "✓"}</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
