import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { RUN_LOG, RUST_LINES, SOURCE_LINES, SPEC } from "../data";
import { resolveRoutine, type ResolvedLink, type RoutineSpec } from "../resurrection/core.js";
import linksJson from "../resurrection/links.json";
import { PunchCard } from "./PunchCard";
import { RustLine } from "./RustViewer";
import { FortranCode } from "./SourceViewer";

const LINKS = linksJson as unknown as Record<string, RoutineSpec>;
const LINE_H = 20;
const ORDER = ["UMAT", "TENF", "VMATMUL", "DETERMINANT", "TRANSPOSE", "SDVINI", "FLOW"];

const KIND = {
  port: { label: "ported", cls: "border-ecto-500/50 bg-ecto-900/50 text-ecto-300" },
  quirk: { label: "quirk tamed", cls: "border-ember-400/50 bg-ember-900/50 text-ember-300" },
  new: { label: "new in 2026", cls: "border-spirit-400/50 bg-spirit-900/50 text-spirit-300" },
  gone: { label: "left in the grave", cls: "border-blood-400/50 bg-blood-900/50 text-blood-300" },
} as const;

export function Chamber() {
  const [name, setName] = useState("UMAT");
  const [active, setActive] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [touring, setTouring] = useState(false);
  const [tick, setTick] = useState(0);

  const unit = SPEC.units.find((u) => u.name === name)!;
  const entry = LINKS[name];
  const risen = RUN_LOG.scope[name]?.status === "scheduled";
  const { snippet, links } = useMemo(
    () => resolveRoutine(entry, SOURCE_LINES, [unit.line_start, unit.line_end], RUST_LINES),
    [entry, unit],
  );
  const link: ResolvedLink | undefined = links[active];

  const fRef = useRef<HTMLDivElement>(null);
  const rRef = useRef<HTMLDivElement>(null);
  const gRef = useRef<HTMLDivElement>(null);

  const select = (n: string) => {
    setName(n);
    setActive(0);
    setNonce((x) => x + 1);
    setTouring(false);
  };

  // Fortran line / Rust line -> link index
  const fOwner = useMemo(() => {
    const m = new Map<number, number>();
    links.forEach((l, k) => {
      if (l.f) for (let i = l.f[0]; i <= l.f[1]; i++) if (!m.has(i)) m.set(i, k);
    });
    return m;
  }, [links]);
  const rOwner = useMemo(() => {
    const m = new Map<number, number>();
    links.forEach((l, k) => {
      if (l.r) for (let i = l.r[0]; i <= l.r[1]; i++) if (!m.has(i)) m.set(i, k);
    });
    return m;
  }, [links]);
  const deadLines = useMemo(() => {
    const s = new Set<number>();
    for (const l of links) if (l.kind === "gone" && l.f && risen) for (let i = l.f[0]; i <= l.f[1]; i++) s.add(i);
    return s;
  }, [links, risen]);

  const scrollTo = useCallback((el: HTMLDivElement | null, range: [number, number] | null, base: number) => {
    if (!el || !range) return;
    const top = (range[0] - base) * LINE_H;
    const bottom = (range[1] - base + 1) * LINE_H;
    const view = el.clientHeight - 28;
    if (top < el.scrollTop || bottom > el.scrollTop + view) {
      el.scrollTo({ top: Math.max(0, top - Math.min(80, view / 4)), behavior: "smooth" });
    }
  }, []);

  const focus = (k: number, from: "f" | "r" | "tour") => {
    setActive(k);
    const l = links[k];
    if (from !== "f") scrollTo(fRef.current, l.f, unit.line_start - 1);
    if (from !== "r") scrollTo(rRef.current, l.r, 0);
  };

  // Walk-through mode
  useEffect(() => {
    if (!touring) return;
    const id = setTimeout(() => {
      const next = (active + 1) % links.length;
      focus(next, "tour");
      if (next === links.length - 1) setTouring(false);
    }, 2600);
    return () => clearTimeout(id);
  });

  // The Rust pane remounts on every reanimation; bring the active link back into view.
  useEffect(() => {
    const l = links[active];
    if (!l) return;
    const id = setTimeout(() => {
      scrollTo(fRef.current, l.f, unit.line_start - 1);
      scrollTo(rRef.current, l.r, 0);
    }, 60);
    return () => clearTimeout(id);
  }, [nonce]);

  // Redraw the stitch connector when scrolling or resizing
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    const f = fRef.current;
    const r = rRef.current;
    f?.addEventListener("scroll", bump, { passive: true });
    r?.addEventListener("scroll", bump, { passive: true });
    window.addEventListener("resize", bump);
    return () => {
      f?.removeEventListener("scroll", bump);
      r?.removeEventListener("scroll", bump);
      window.removeEventListener("resize", bump);
    };
  }, [name]);

  const [stitch, setStitch] = useState<{ y1a: number; y1b: number; y2a: number; y2b: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const g = gRef.current;
    if (!g || !link?.f || !link?.r || !risen) {
      setStitch(null);
      return;
    }
    const gr = g.getBoundingClientRect();
    const span = (el: HTMLDivElement | null, prefix: string, a: number, b: number): [number, number] | null => {
      if (!el) return null;
      const box = el.getBoundingClientRect();
      const ra = document.getElementById(`${prefix}${a}`)?.getBoundingClientRect();
      const rb = document.getElementById(`${prefix}${b}`)?.getBoundingClientRect();
      if (!ra || !rb) return null;
      const lo = box.top + 28;
      const clamp = (y: number) => Math.min(Math.max(y, lo), box.bottom) - gr.top;
      return [clamp(ra.top), clamp(rb.bottom)];
    };
    const f = span(fRef.current, "cf-", link.f[0], link.f[1]);
    const r = span(rRef.current, "cr-", link.r[0], link.r[1]);
    setStitch(f && r ? { y1a: f[0], y1b: f[1], y2a: r[0], y2b: r[1], h: gr.height } : null);
  }, [link, tick, risen, name, nonce]);

  const cases = RUN_LOG.parity?.cases_per_routine[name];
  const bit = RUN_LOG.parity?.bit_identical.find((b) => b.test.startsWith(name.toLowerCase()));
  const exactness = bit ? `bit-identical on ${bit.identical.toLocaleString()}/${bit.total.toLocaleString()} outputs` : entry.exactness;
  const cardLine = link?.f ? link.f[0] : unit.line_start - 1;
  const hazards = unit.hazards.filter((h) => h.severity === "error");

  return (
    <div className="flex flex-col gap-5">
      {/* Graveyard row */}
      <section className="panel relative overflow-hidden px-4 pt-4 pb-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-bone-50">The Resurrection Chamber</h2>
            <p className="text-sm text-bone-300">
              Pick a grave. The Fortran 77 is on the left and its resurrected Rust on the right. Hover or step through the links to see what each line turned into.
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setNonce((x) => x + 1)} className="rounded-lg border border-ecto-500/60 bg-ecto-900/50 px-3 py-1.5 text-xs font-semibold text-ecto-300 hover:bg-ecto-900/80">
              ⚡ Reanimate
            </button>
            <button
              type="button"
              onClick={() => {
                if (!touring) focus(0, "tour");
                setTouring((t) => !t);
              }}
              className="rounded-lg border border-ember-400/60 bg-ember-900/40 px-3 py-1.5 text-xs font-semibold text-ember-300 hover:bg-ember-900/70"
            >
              {touring ? "❚❚ Pause tour" : "▶ Guided tour"}
            </button>
          </div>
        </div>
        <div className="mt-4 flex items-end gap-3 overflow-x-auto pb-0 scroll-thin">
          {ORDER.map((n) => {
            const u = SPEC.units.find((x) => x.name === n)!;
            const up = RUN_LOG.scope[n]?.status === "scheduled";
            const sel = n === name;
            return (
              <button
                type="button"
                key={n}
                onClick={() => select(n)}
                aria-pressed={sel}
                className={`tomb group relative flex w-32 shrink-0 flex-col items-center rounded-t-[3rem] border-x-2 border-t-2 px-2 pt-3 pb-3 text-center transition ${
                  sel ? "-translate-y-1 border-ecto-400 bg-crypt-700" : "border-crypt-500 bg-crypt-800 hover:-translate-y-0.5"
                } ${up ? "tomb-risen" : ""}`}
              >
                <span className="text-xl">{up ? "🧟" : n === "SDVINI" ? "⚰️" : "💀"}</span>
                <span className="mt-1 font-mono text-[12px] font-bold text-bone-50">{n}</span>
                <span className="text-[9px] tracking-widest text-bone-500 uppercase">
                  L{u.line_start}–{u.line_end}
                </span>
                <span className={`mt-1 text-[10px] font-bold tracking-[0.15em] uppercase ${up ? "text-ecto-400" : "text-bone-500"}`}>{up ? "Risen 2026" : "R.I.P."}</span>
              </button>
            );
          })}
          <div className="ml-auto hidden self-center pb-3 text-right text-[11px] text-bone-500 lg:block">
            <div className="font-mono text-ecto-400">
              {Object.values(RUN_LOG.scope).filter((s) => s.status === "scheduled").length}/{SPEC.units.length} risen
            </div>
            source sha256 {SPEC.source.sha256.slice(0, 10)}… unmodified
          </div>
        </div>
        <div className="h-3 bg-[linear-gradient(to_bottom,#1b1f2c,#0b0d14)]" />
      </section>

      {/* Vitals */}
      <section className="grid gap-3 md:grid-cols-[1.2fr_1fr]">
        <div className="panel flex items-center gap-4 px-4 py-3">
          <div className="text-3xl">{risen ? "🧟" : "🪦"}</div>
          <div className="min-w-0">
            <div className="font-mono text-lg font-bold text-bone-50">
              {unit.kind} {name}
            </div>
            <div className="font-display text-sm text-bone-300 italic">“{entry.epitaph}”</div>
          </div>
        </div>
        <div className="panel flex items-center gap-4 px-4 py-3">
          <svg viewBox="0 0 200 40" className="h-10 w-40 shrink-0" aria-hidden>
            <path
              className={risen ? "ecg" : ""}
              d={risen ? "M0 22 H55 L62 22 L68 6 L76 36 L82 18 L88 22 H200" : "M0 22 H200"}
              fill="none"
              stroke={risen ? "#6ff09a" : "#414a63"}
              strokeWidth="2"
            />
          </svg>
          <div className="text-xs">
            <div className="font-semibold tracking-[0.14em] text-bone-500 uppercase">Vital signs</div>
            {risen ? (
              <div className="text-bone-100">
                <span className="font-mono text-ecto-400">{cases?.toLocaleString()}</span> proptest cases vs gfortran · {exactness}
              </div>
            ) : (
              <div className="text-blood-300">No pulse. {hazards.length ? `${hazards.length} compile errors found by the analyzer.` : RUN_LOG.scope[name]?.reason}</div>
            )}
          </div>
        </div>
      </section>

      {/* Before / After */}
      <section className="grid min-h-0 gap-0 lg:grid-cols-[1fr_64px_1fr]">
        <div className="crt panel flex h-[600px] min-w-0 flex-col overflow-hidden border-ember-400/30">
          <header className="flex items-center justify-between border-b border-ember-400/20 bg-[#0d0a05] px-4 py-2.5">
            <div>
              <div className="text-xs font-bold tracking-[0.22em] text-ember-400 uppercase">Before · The Crypt</div>
              <div className="font-mono text-[11px] text-ember-300/60">Fortran 77 (ANSI X3.9-1978) · fixed form · Abaqus only</div>
            </div>
            <span className="font-mono text-[11px] text-ember-300/50">SUBROUTINES.FOR</span>
          </header>
          <div ref={fRef} className="scroll-thin relative min-h-0 flex-1 overflow-auto bg-[#0a0804] font-mono text-[12.5px]">
            <div className="sticky top-0 z-10 flex h-7 items-center border-b border-ember-400/10 bg-[#0d0a05] text-[10px] text-ember-300/50">
              <span className="w-12 pr-3 text-right">col</span>
              <span className="whitespace-pre">{"12345▕6▕7" + "·".repeat(30) + "72▕73-80"}</span>
            </div>
            {Array.from({ length: unit.line_end - unit.line_start + 1 }, (_, k) => {
              const i = unit.line_start - 1 + k;
              const line = SOURCE_LINES[i];
              const owner = fOwner.get(i);
              const on = owner !== undefined && owner === active;
              const dead = deadLines.has(i);
              const comment = /^[Cc*!]/.test(line);
              return (
                <div
                  id={`cf-${i}`}
                  key={i}
                  onMouseEnter={() => owner !== undefined && focus(owner, "f")}
                  className={`flex cursor-default ${on ? "bg-ember-400/20 shadow-[inset_3px_0_0_#ffb347]" : owner !== undefined ? "hover:bg-ember-400/10" : ""} ${dead ? "opacity-45" : ""}`}
                  style={{ height: LINE_H, lineHeight: `${LINE_H}px` }}
                >
                  <span className="w-12 shrink-0 pr-3 text-right text-ember-300/35 select-none">{i + 1}</span>
                  <span className={`whitespace-pre phosphor ${dead ? "line-through decoration-blood-400/60" : ""}`}>
                    {comment ? <span className="text-ember-300/40 italic">{line || " "}</span> : <FortranCode line={line} amber />}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* stitches */}
        <div ref={gRef} className="relative hidden lg:block" aria-hidden>
          {stitch && (
            <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 64 ${stitch.h}`} preserveAspectRatio="none">
              <path
                d={`M0 ${stitch.y1a} C32 ${stitch.y1a} 32 ${stitch.y2a} 64 ${stitch.y2a} L64 ${stitch.y2b} C32 ${stitch.y2b} 32 ${stitch.y1b} 0 ${stitch.y1b} Z`}
                fill={link?.kind === "quirk" ? "rgb(255 179 71 / 0.14)" : "rgb(52 217 120 / 0.14)"}
              />
              <path d={`M0 ${(stitch.y1a + stitch.y1b) / 2} C32 ${(stitch.y1a + stitch.y1b) / 2} 32 ${(stitch.y2a + stitch.y2b) / 2} 64 ${(stitch.y2a + stitch.y2b) / 2}`} fill="none" stroke="#6ff09a" strokeWidth="2" strokeDasharray="5 4" className="stitch" />
              {[0.2, 0.4, 0.6, 0.8].map((t) => {
                const ya = (stitch.y1a + stitch.y1b) / 2;
                const yb = (stitch.y2a + stitch.y2b) / 2;
                const y = ya + (yb - ya) * (3 * t * t - 2 * t * t * t);
                return <path key={t} d={`M${64 * t - 3} ${y - 6} L${64 * t + 3} ${y + 6}`} stroke="#bdb8ad" strokeWidth="2" strokeLinecap="round" />;
              })}
            </svg>
          )}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-xl">⚡</div>
        </div>

        <div className="risen panel relative flex h-[600px] min-w-0 flex-col overflow-hidden border-ecto-500/40">
          <div className="drip" />
          <header className="relative z-10 flex items-center justify-between border-b border-ecto-500/20 bg-[#07130c] px-4 py-2.5">
            <div>
              <div className="text-xs font-bold tracking-[0.22em] text-ecto-400 uppercase">After · Risen</div>
              <div className="font-mono text-[11px] text-ecto-300/70">Rust 2021 · #![forbid(unsafe_code)] · native + wasm32</div>
            </div>
            <span className="font-mono text-[11px] text-ecto-300/60">oracle-harness/src/lib.rs</span>
          </header>
          {risen ? (
            <div ref={rRef} key={`${name}-${nonce}`} className="scroll-thin relative min-h-0 flex-1 overflow-auto bg-[#050b07] font-mono text-[12.5px]">
              <div className="zap pointer-events-none absolute inset-0 z-20" />
              <div className="stamp pointer-events-none absolute top-10 right-4 z-20">IT’S ALIVE!</div>
              <div className="sticky top-0 z-10 flex h-7 items-center border-b border-ecto-500/10 bg-[#07130c] px-3 text-[10px] text-ecto-300/50">
                {snippet.lines.length} lines · {entry.rust.length} items from lib.rs
              </div>
              {snippet.lines.map((line, i) => {
                const owner = rOwner.get(i);
                const on = owner !== undefined && owner === active;
                return (
                  <div
                    id={`cr-${i}`}
                    key={i}
                    onMouseEnter={() => owner !== undefined && focus(owner, "r")}
                    className={`rise flex ${on ? "bg-ecto-500/20 shadow-[inset_3px_0_0_#6ff09a]" : owner !== undefined ? "hover:bg-ecto-500/10" : ""}`}
                    style={{ height: LINE_H, lineHeight: `${LINE_H}px`, animationDelay: `${Math.min(i * 9, 900)}ms` }}
                  >
                    <span className="w-12 shrink-0 pr-3 text-right text-ecto-300/30 select-none">{snippet.origin[i] || ""}</span>
                    <span className="whitespace-pre">
                      <RustLine text={line} />
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 bg-[#050608] p-8 text-center">
              <div className="coffin grid h-48 w-32 place-items-center text-4xl">⚰️</div>
              <div className="font-display text-xl text-bone-100">Still buried</div>
              <ul className="max-w-sm space-y-1 text-sm text-bone-300">
                {entry.causes.map((c) => (
                  <li key={c}>✝ {c}</li>
                ))}
              </ul>
              {hazards.length > 0 && (
                <div className="flex flex-wrap justify-center gap-1.5">
                  {hazards.map((h) => (
                    <span key={h.code + h.line} className="chip border-blood-400/50 bg-blood-900/40 text-blood-300">
                      {h.code} · L{h.line}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Active link explanation */}
      {link && (
        <section className="panel flex flex-wrap items-center gap-3 px-4 py-3" aria-live="polite">
          <span className="font-mono text-xs text-bone-500">
            {active + 1}/{links.length}
          </span>
          <span className={`chip ${KIND[link.kind].cls}`}>{KIND[link.kind].label}</span>
          <span className="font-mono text-xs text-ember-300">{link.f ? `F77 L${link.f[0] + 1}${link.f[1] > link.f[0] ? `–${link.f[1] + 1}` : ""}` : "—"}</span>
          <span className="text-bone-500">→</span>
          <span className="font-mono text-xs text-ecto-300">{link.r ? `lib.rs L${snippet.origin[link.r[0]]}${link.r[1] > link.r[0] ? `–${snippet.origin[link.r[1]]}` : ""}` : "not ported"}</span>
          <p className="min-w-[16rem] flex-1 text-sm text-bone-100">{link.note}</p>
          <div className="flex gap-1">
            <button type="button" onClick={() => focus((active - 1 + links.length) % links.length, "tour")} className="rounded-md border border-crypt-600 bg-crypt-800 px-2 py-1 text-xs text-bone-300" aria-label="Previous link">
              ◀
            </button>
            <button type="button" onClick={() => focus((active + 1) % links.length, "tour")} className="rounded-md border border-crypt-600 bg-crypt-800 px-2 py-1 text-xs text-bone-300" aria-label="Next link">
              ▶
            </button>
          </div>
        </section>
      )}

      {/* Autopsy + punch card */}
      <section className="grid gap-5 xl:grid-cols-[1fr_1.35fr]">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="panel px-4 py-3">
            <h3 className="mb-2 text-xs font-bold tracking-[0.18em] text-blood-300 uppercase">✝ Cause of death</h3>
            <ul className="space-y-1.5 text-[13px] text-bone-300">
              {entry.causes.map((c) => (
                <li key={c} className="flex gap-2">
                  <span className="text-blood-400">✗</span>
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <div className="panel px-4 py-3">
            <h3 className="mb-2 text-xs font-bold tracking-[0.18em] text-ecto-300 uppercase">⚡ Resurrection procedure</h3>
            <ul className="space-y-1.5 text-[13px] text-bone-300">
              {entry.procedure.map((c) => (
                <li key={c} className="flex gap-2">
                  <span className="text-ecto-400">✓</span>
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="panel px-4 py-3">
          <h3 className="mb-2 text-xs font-bold tracking-[0.18em] text-ember-300 uppercase">🃏 How this line was stored in 1978</h3>
          <PunchCard line={SOURCE_LINES[cardLine]} lineNo={cardLine + 1} />
        </div>
      </section>
    </div>
  );
}
