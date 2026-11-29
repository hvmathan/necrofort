import type { CSSProperties } from "react";

// Decorative Kiroween backdrop: moon, drifting fog, bats, distant lightning.
// Purely visual (aria-hidden, no pointer events); motion stops under prefers-reduced-motion.
function Bat({ className, style }: { className: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 64 28" className={className} style={style}>
      <path
        className="bat-wings"
        d="M32 10c-2-4-5-6-8-6 1 2 1 4 0 5-3-3-8-4-13-2 3 1 5 3 5 6-3-1-7 0-10 3 5-1 10 0 13 4 2-3 5-4 8-3 1 2 3 3 5 3s4-1 5-3c3-1 6 0 8 3 3-4 8-5 13-4-3-3-7-4-10-3 0-3 2-5 5-6-5-2-10-1-13 2-1-1-1-3 0-5-3 0-6 2-8 6z"
        fill="#05060a"
      />
    </svg>
  );
}

export function Atmosphere() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
      <div className="lightning absolute inset-0" />
      <div className="moon absolute top-10 right-[8%] h-40 w-40 rounded-full" />
      <Bat className="bat absolute top-[12%] h-6 w-14" style={{ animationDelay: "0s" }} />
      <Bat className="bat absolute top-[22%] h-4 w-10" style={{ animationDelay: "-7s", animationDuration: "26s" }} />
      <Bat className="bat absolute top-[8%] h-5 w-12" style={{ animationDelay: "-15s", animationDuration: "31s" }} />
      <div className="fog fog-a absolute -bottom-24 left-0 h-72 w-[200%]" />
      <div className="fog fog-b absolute -bottom-32 left-0 h-80 w-[200%]" />
      <svg className="absolute bottom-0 left-0 h-28 w-full opacity-80" viewBox="0 0 1200 120" preserveAspectRatio="none">
        <path
          d="M0 120 V88 Q60 70 120 86 T240 84 T380 90 L400 90 V66 Q412 52 424 66 V90 L520 92 Q600 74 700 88 L760 88 V60 Q776 42 792 60 V88 L860 90 Q960 72 1060 90 L1100 90 V70 Q1110 58 1120 70 V90 Q1160 84 1200 88 V120 Z"
          fill="#05060a"
        />
        <path d="M410 70 h28 M424 56 v26 M770 64 h44 M792 48 v32" stroke="#0b0d14" strokeWidth="4" />
      </svg>
    </div>
  );
}
