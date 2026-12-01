import { useEffect, useMemo, useRef } from "react";
import { RUST_LINES } from "../data";
import type { RunLog, SpecUnit } from "../types";
import { Chip } from "./ui";

const LINE_H = 20;

/**
 * 0-based [start, end] line range of `pub fn <name>(` in lib.rs, including the
 * doc comments and attributes directly above it, through the closing brace.
 */
export function findRustFn(lines: string[], name: string): [number, number] | null {
  const sig = new RegExp(`^pub fn ${name}\\s*\\(`);
  const at = lines.findIndex((l) => sig.test(l));
  if (at < 0) return null;
  let start = at;
  while (start > 0 && /^\s*(\/\/\/|#\[)/.test(lines[start - 1])) start--;
  let depth = 0;
  let seen = false;
  for (let i = at; i < lines.length; i++) {
    const code = lines[i].split("//")[0];
    for (const ch of code) {
      if (ch === "{") {
        depth++;
        seen = true;
      } else if (ch === "}") depth--;
    }
    if (seen && depth === 0) return [start, i];
  }
  return null;
}

/** The resurrected Rust (oracle-harness/src/lib.rs), scrolled to the port of the selected unit. */
export function RustViewer({ unit, log }: { unit: SpecUnit | null; log: RunLog }) {
  const ref = useRef<HTMLDivElement>(null);
  const scope = unit ? log.scope[unit.name] : undefined;
  const rustName = scope?.status === "scheduled" ? scope.rust : undefined;
  const range = useMemo(() => (rustName ? findRustFn(RUST_LINES, rustName) : null), [rustName]);
  const cases = unit ? log.parity?.cases_per_routine[unit.name] : undefined;

  useEffect(() => {
    if (!ref.current) return;
    const top = range ? Math.max(0, (range[0] - 2) * LINE_H) : 0;
    ref.current.scrollTo({ top, behavior: "smooth" });
  }, [range]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-mono text-bone-300">oracle-harness/src/lib.rs</span>
        <Chip tone="ecto">#![forbid(unsafe_code)]</Chip>
        {range && rustName ? (
          <>
            <Chip tone="ecto">
              {unit?.name} → {rustName}() · lines {range[0] + 1}-{range[1] + 1}
            </Chip>
            {cases ? <Chip tone="ecto">{cases.toLocaleString()} proptest cases ✓</Chip> : null}
          </>
        ) : (
          <Chip tone="blood">
            {unit?.name ?? "unit"} not resurrected{scope?.reason ? `: ${scope.reason}` : ""}
          </Chip>
        )}
      </div>
      <div ref={ref} className="scroll-thin min-h-0 flex-1 overflow-auto rounded-xl border border-crypt-700 bg-crypt-950/80 font-mono text-[12.5px]">
        {RUST_LINES.map((line, i) => {
          const inFn = range !== null && i >= range[0] && i <= range[1];
          return (
            <div
              key={i}
              className={`flex ${inFn ? "bg-ecto-500/[0.07] shadow-[inset_3px_0_0_#34d978]" : range ? "opacity-45" : ""}`}
              style={{ lineHeight: `${LINE_H}px` }}
            >
              <span className={`w-12 shrink-0 pr-3 text-right select-none ${inFn ? "text-ecto-400/80" : "text-crypt-500"}`}>{i + 1}</span>
              <span className="whitespace-pre">
                <RustLine text={line} />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TOKEN =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(#!?\[[^\]]*\])|\b(pub|fn|let|mut|const|struct|enum|impl|for|in|if|else|match|return|use|mod|while|loop|break|continue|as|self|Self|where|type)\b|\b(f64|f32|usize|i32|u8|bool|Vec|Result|Option|Ok|Err|Some|None|String)\b|(\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b)|([a-z_][a-z0-9_]*!)/g;

export function RustLine({ text }: { text: string }) {
  const out: { t: string; c: string }[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push({ t: text.slice(last, m.index), c: "text-bone-100" });
    const c = m[1]
      ? /F77|\/\/\s*[A-Z]+\(/.test(m[1])
        ? "text-ember-300/90 italic"
        : "text-bone-500 italic"
      : m[2]
        ? "text-ecto-300"
        : m[3]
          ? "text-spirit-300"
          : m[4]
            ? "font-semibold text-frost-400"
            : m[5]
              ? "text-spirit-300"
              : m[6]
                ? "text-ember-300"
                : "text-ecto-400";
    out.push({ t: m[0], c });
    last = m.index + m[0].length;
  }
  out.push({ t: text.slice(last), c: "text-bone-100" });
  return (
    <>
      {out.map((p, i) => (
        <span key={i} className={p.c}>
          {p.t || (i === 0 ? " " : "")}
        </span>
      ))}
    </>
  );
}
