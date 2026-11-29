import { useEffect, useState } from "react";
import { Atmosphere } from "./components/Atmosphere";
import { Chamber } from "./components/Chamber";
import { Dashboard } from "./components/Dashboard";
import { Lab } from "./components/Lab";
import { RUN_LOG } from "./data";

type Tab = "chamber" | "dashboard" | "lab";

const TABS: { id: Tab; label: string; icon: string; hint: string }[] = [
  { id: "chamber", label: "Resurrection Chamber", icon: "⚡", hint: "Before → After" },
  { id: "dashboard", label: "Graveyard & Swarm", icon: "🕸️", hint: "the agent run" },
  { id: "lab", label: "Live WASM Lab", icon: "🧬", hint: "run it" },
];

function tabFromHash(): Tab {
  const h = window.location.hash.replace("#", "");
  return h === "lab" || h === "dashboard" ? h : "chamber";
}

export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash);

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const cases = RUN_LOG.parity?.total_cases ?? 0;

  return (
    <>
      <Atmosphere />
      <div className="relative z-10 mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-5 md:px-8">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full border border-ember-400/30 bg-ember-900/30 px-4 py-1.5 text-center text-[11px] font-semibold tracking-[0.22em] text-ember-300 uppercase">
          <span>🎃 Kiroween 2026</span>
          <span className="text-ember-400/50">✦</span>
          <span>Resurrection category</span>
          <span className="text-ember-400/50">✦</span>
          <span>Built with Kiro</span>
        </div>
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="relative">
            <svg aria-hidden viewBox="0 0 60 60" className="absolute -top-4 -left-6 h-14 w-14 opacity-40">
              <path d="M0 0 L60 60 M0 0 L60 20 M0 0 L20 60 M0 0 L45 50 M8 8 Q20 4 28 10 M8 8 Q4 20 10 28 M16 16 Q34 10 46 20 M16 16 Q10 34 20 46" stroke="#bdb8ad" strokeWidth="0.8" fill="none" />
            </svg>
            <h1 className="title-flicker font-display text-4xl font-bold tracking-wide text-bone-50 md:text-5xl">
              Necro<span className="text-ecto-400">Fort</span>
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-bone-300">
              A Fortran 77 cartilage model, dead in a fixed-form grave, raised as memory-safe Rust + WebAssembly. Kiro agents dug it up, and{" "}
              <span className="font-mono text-ecto-300">{cases.toLocaleString()}</span> property tests against <code className="kbd">gfortran</code> prove it came back unchanged.
            </p>
          </div>
          <nav className="flex flex-wrap gap-1 rounded-xl border border-crypt-700 bg-crypt-900/80 p-1 backdrop-blur" role="tablist">
            {TABS.map((t) => (
              <a
                key={t.id}
                href={`#${t.id}`}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${tab === t.id ? "bg-ecto-900/70 text-ecto-300 shadow-[inset_0_0_0_1px_rgb(52_217_120/0.4)]" : "text-bone-300 hover:text-bone-50"}`}
              >
                <span className="mr-1.5">{t.icon}</span>
                {t.label}
                <span className="ml-1.5 hidden text-[10px] text-bone-500 xl:inline">{t.hint}</span>
              </a>
            ))}
          </nav>
        </header>
        <main>{tab === "chamber" ? <Chamber /> : tab === "dashboard" ? <Dashboard /> : <Lab />}</main>
        <footer className="flex flex-wrap justify-between gap-2 border-t border-crypt-800 pt-4 text-xs text-bone-500">
          <span>
            MIT · Target: BioUMAT © 2019 Seyed Shayan Sajjadinia (MIT), untouched in <code>targets/bioumat/</code>
          </span>
          <a className="text-ecto-400 hover:underline" href="https://github.com/hvmathan/necrofort" target="_blank" rel="noreferrer">
            github.com/hvmathan/necrofort ↗
          </a>
        </footer>
      </div>
    </>
  );
}
