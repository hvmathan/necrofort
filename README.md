# 🪦 NecroFort ⚡

**Kiroween 2026 · Resurrection category · Built with Kiro**

> **NecroFort** = *necro* (Greek for "dead", as in raising the dead) + *Fort*ran, and a safe *fort*ress for the code to live in now.

**▶ Live demo: https://hvmathan.github.io/necrofort/**

## Why this matters

Cartilage is the smooth, rubbery layer that covers the ends of the bones in your knees, hips and other joints. It lets them glide and absorbs shocks. When it wears away, bone grinds on bone: that's **osteoarthritis**, one of the most common causes of joint pain and disability worldwide.

To understand how cartilage fails, researchers build computer models of it and test virtual tissue instead of real patients. [BioUMAT](https://github.com/shayansss/bioumat) is one of those models. It describes how healthy and osteoarthritic cartilage pushes back when squeezed, and it was used in [a 2019 study](https://doi.org/10.1177/0954411919854011) of how cartilage degenerates.

There's a catch. Although the model is recent, it's written in **Fortran 77, a language from 1978**. Each line must fit the columns of an 80-column punch card, the code jumps around with `GO TO`, and it only runs inside one expensive engineering simulator. Much of today's research code is trapped this way.

**NecroFort brings it back to life** as modern, memory-safe Rust that runs on any computer and in any web browser. Thousands of automated tests prove the new version gives the same answers as the original.

**Why resurrect it?** Code that is locked in an old language and a single tool is hard to share, check, or improve. Once it is free, researchers, students and future tools can:
- run it anywhere,
- teach with it,
- connect it to modern software,
- keep extending it.

**Bringing old science back to life keeps it useful as our knowledge grows.**

## 👻 How Kiro raised the dead

Kiro did the actual resurrection work: reading the Fortran, writing the Rust, running every check, and opening every pull request. Most of that came from a few plain-language instructions written into the repo. Here's what each Kiro feature did:

- **🧭 Steering: Kiro learned 1970s Fortran rules before touching the code.** [`.kiro/steering/`](.kiro/steering/) gives Kiro three standing instructions:
  - `f77-semantics.md`: punch-card columns, implicit I–N typing, 1-based column-major arrays, and how to remove `GO TO`s safely.
  - `rust-wasm-rules.md`: no `unsafe` code, explicit state instead of hidden globals, and browser entrypoints.
  - `verification-loop.md`: no change counts as done until four checks pass, and at most 5 repair attempts.

  These rules shaped every line Kiro wrote.
- **📜 Spec: a plan Kiro could follow, check off, and be held to.** [`.kiro/specs/f77-resurrection/`](.kiro/specs/f77-resurrection/) holds:
  - the requirements, in EARS format ("WHEN … THEN the Rust port SHALL …")
  - a design with an analysis of each Fortran routine
  - a task list: all 19 Phase 1 and Phase 2 tasks are done, and 3 more (`FLOW`, `SDVINI`, a smarter healer) are queued for later
- **🪝 Hooks: automatic checks on every edit.** [`.kiro/hooks/on-rust-edit.json`](.kiro/hooks/on-rust-edit.json) runs the full test suite against the original Fortran whenever Kiro saves a Rust file, so wrong translations are caught right away.
- **🤖 The Kiro agent did the heavy lifting end to end:**
  - set up gfortran, wasm-pack and the WebAssembly target in a locked-down sandbox
  - ported all five routines, including UMAT's `GO TO 80/90` loop
  - wrote the 7,168-case proof against gfortran, planted bugs to prove the tests catch them, and fixed what it found
  - built the analyzer, the self-healing pipeline and this web UI
  - opened PRs #1–#3 and published the live site
- **🔁 The same loop, written down.** [`orchestrator/`](orchestrator/) turns Kiro's workflow into a repeatable pipeline: **Parse → Spec → Transmute → Oracle Gate → Self-Heal → PR**. It writes Kiro-style specs for each routine, and its `--demo-bug` mode shows a planted bug being caught and repaired automatically.

**The result:** a 2019 cartilage model, written in a 1978 language, now runs in your browser in microseconds. It is proven, test by test, to match the original. Kiro did the work, and the repo holds the steering, spec and hooks that guided it.

> NecroFort is a software demonstration. It reproduces a published research model; it is not a medical device and must not be used for diagnosis or treatment.

![The Resurrection Chamber: Fortran 77 UMAT on the left, its Rust port on the right, linked line by line](docs/screenshots/chamber-umat.png)

## What was resurrected

The target is [BioUMAT](https://github.com/shayansss/bioumat) by Seyed Shayan Sajjadinia (MIT, 2019). It is an Abaqus user material (UMAT) for multiphasic articular cartilage: a fibril network, a neo-Hookean matrix, and GAG osmotic pressure. It is written in Fortran 77 (the ANSI X3.9-1978 standard), in fixed form, and only runs inside the commercial Abaqus solver. The source in [`targets/bioumat/`](targets/bioumat/) is byte-for-byte unchanged (sha256 `edabea62…0bd5`).

| | Before: Fortran 77 | After: Rust + WASM |
|---|---|---|
| Layout | Punch-card columns: labels 1–5, continuation 6, code 7–72 | Free-form Rust 2021 |
| Build | Needs Abaqus' private `ABA_PARAM.INC` | `cargo build`, or `wasm-pack build --target web` |
| Control flow | `GO TO 80` / `GO TO 90` backward jumps | One `for` loop plus a final pass |
| State | 37 by-reference arguments; mutates the caller's `DFGRD1`, then restores it | Explicit `&mut UmatState`; the input is never mutated |
| Safety | Out-of-bounds writes when `N < 4` | `#![forbid(unsafe_code)]`; bad sizes return `Result` errors |
| Where it runs | Inside the Abaqus solver | Native Rust, and any browser (31,554-byte `.wasm`) |
| Proof | none | 7,168 proptest cases vs. gfortran; UMAT bit-identical on every compared output |

### Routines

| Fortran routine | Lines | Status | Rust | Differential tests vs. gfortran |
|---|---|---|---|---|
| `UMAT` | 122–392 | 🧟 risen | `umat()` | 1,024 cases, bit-identical (46,849/46,849 outputs in the committed run) |
| `TENF` | 439–461 | 🧟 risen | `tenf()` | 1,024 cases, bit-identical |
| `VMATMUL` | 423–435 | 🧟 risen | `vmatmul()` | 2,048 cases, within 8·ε·Σ\|a·b\|, untouched entries checked bit for bit |
| `DETERMINANT` | 413–419 | 🧟 risen | `determinant()` | 2,048 cases (general and near-singular), within 16·ε·Σ\|terms\| |
| `TRANSPOSE` | 400–409 | 🧟 risen | `transpose()` | 1,024 cases, bit-identical |
| `SDVINI` | 9–99 | ⚰️ buried | – | does not compile as written (`CALL RANDOM-NUMBER`, integer `.OR.`) |
| `FLOW` | 104–116 | 💀 buried | – | pore-fluid boundary condition, scheduled for later |

## The web demo

Three tabs, all static and built from the real artefacts in this repository.

### ⚡ Resurrection Chamber (Before → After)

Pick a tombstone. The Fortran sits on the left in an amber CRT "crypt", and its Rust port appears on the right with a lightning flash. Hover any line, or press **▶ Guided tour**, and a stitched connector links the Fortran statement to the Rust that replaced it. Each link is labelled *ported*, *quirk tamed*, *new in 2026*, or *left in the grave*. The bottom row shows the cause of death, the resurrection procedure, and the selected line punched on an IBM 80-column card (029 keypunch code). The card is why the code had to fit in columns 7–72.

The 62 Fortran ↔ Rust links live in [`web-demo/src/resurrection/links.json`](web-demo/src/resurrection/links.json). `npm run build` checks that every link still resolves against the real source files, so the links can't drift out of date silently.

![TENF: the line the demo bug breaks, with its punch card](docs/screenshots/chamber-tenf.png)

Routines that were not resurrected say why. The analyzer's compile errors are shown on the coffin:

![SDVINI is still buried](docs/screenshots/chamber-sdvini.png)

### 🕸️ Graveyard & Swarm Dashboard

A replay of a real orchestrator run (`orchestrator/out/run_log.json`):
- **State graph:** Parse → Spec → Transmute → Oracle Gate → Self-Heal → PR.
- **Self-heal:** the bug planted by `--demo-bug`, the shrunk proptest counterexample that caught it, and the one-line fix.
- **PR status:** with a live refresh from the GitHub API.
- **Source vs. spec or Rust:** the Fortran source next to either the generated Kiro spec or the resurrected Rust.

![Dashboard](docs/screenshots/dashboard.png)

![Dashboard: Resurrected Rust tab jumps to umat()](docs/screenshots/dashboard-rust.png)

### 🧬 Live WASM BioUMAT Lab

This tab runs the resurrected UMAT in the browser as WebAssembly:
- **Inputs:** six sliders for the deformation gradient F, plus cartilage depth and healthy vs. osteoarthritic tissue.
- **Plots:** σ22 split into fibrillar, matrix and GAG parts; and b = F Fᵀ over a stretch sweep.
- **Jacobian:** the DDSDDE matrix as a heatmap. It is computed by the loop that replaced `GO TO 80/90`.
- **Benchmark:** in headless Chromium, one UMAT call (7 stress passes) took 4–10 µs across runs.

![WASM Lab](docs/screenshots/lab.png)

## How it works

```mermaid
flowchart LR
  F["targets/bioumat/SUBROUTINES.FOR<br/>(untouched F77)"] --> A["f77_analyzer.py<br/>fixed-form parse"]
  A --> S["Kiro spec<br/>spec.json / spec.md"]
  S --> T["Transmute<br/>Rust ports in oracle-harness"]
  T --> G{"Oracle gate<br/>gfortran · cargo test<br/>clippy · wasm-pack"}
  G -- "proptest counterexample" --> H["Self-heal<br/>max 5 attempts"]
  H --> G
  G -- "4/4 pass" --> P["Draft PR"]
  G -- "budget spent" --> B["Blocked + report"]
  T --> W["oracle-harness/pkg<br/>.wasm"] --> UI["web-demo"]
```

- **[`oracle-harness/`](oracle-harness/)** holds the Rust ports, with `#![forbid(unsafe_code)]` and `#[wasm_bindgen]` entrypoints.
  - `build.rs` copies the routines unchanged, writes a minimal `ABA_PARAM.INC`, and compiles them with `gfortran -std=legacy`. The result is linked into the test binaries only.
  - `tests/differential_pbt.rs` holds the only `unsafe` code in the repo: the FFI calls into that Fortran build. It runs 7 properties × 1,024 cases.
- **[`orchestrator/`](orchestrator/)** is Python, standard library only.
  - `f77_analyzer.py` parses fixed-form source: columns, labels, continuation lines, implicit I–N typing, `COMMON`, the `CALL` graph, `GO TO`s, and hazards. It writes a Kiro spec.
  - `graph.py` runs the state machine. On a failure, the self-heal step sees only the shrunk counterexample, and it gives up after 5 attempts.
  - With `--demo-bug`, it plants a classic 1-based-index slip (`v[5]` for `V(5)`), catches it, and heals it.
- **[`web-demo/`](web-demo/)** is the React + Vite + Tailwind UI.
- **[`.kiro/`](.kiro/)** holds the steering (F77 semantics, Rust/WASM rules, the verification gate), the `f77-resurrection` spec, and the hook that runs `cargo test` on Rust edits.

### What the analyzer found in the 2019 code

- `CALL RANDOM-NUMBER(RPHI)` and `STATEV(1).EQ.(5.OR.6)` are why `SDVINI` does not compile.
- Single-precision literals (`1.4`, `0.59`) in double-precision code.
- A local array named `INDEX` that hides the intrinsic of the same name.
- The DO variable `i` carries state across the `GO TO 80` loop.
- A stray `END` at line 463.

### The self-heal demo

`python3 orchestrator/graph.py --demo-bug` plants `m[ix(3, 1)] = v[5]` for the Fortran `M(3,1)=V(5)`. The bug compiles, passes clippy, and stays in bounds. Only the differential test catches it:

1. proptest shrinks the failure to `V = [0, 0, 0, 0, 0, -883.4]`. The oracle returns `0`, but the Rust returns `-883.4`.
2. Self-heal matches the oracle's value to `V(5)` and rewrites `v[5]` to `v[4]`. The fix is identical to the reference translation.
3. The gate re-runs, and all 4 checks pass with 7,168 cases.

## Verification

Every check runs locally. The Pages workflow only builds and publishes the demo.

| Check | Result |
|---|---|
| `gfortran -std=legacy` on the unchanged routines | ✅ GNU Fortran 11.5 |
| `cargo test` (10 unit + 8 integration tests) | ✅ 7 properties × 1,024 = 7,168 cases vs. gfortran |
| `cargo clippy --all-targets -- -D warnings`, `cargo fmt --check` | ✅ clean |
| `wasm-pack build --target web` | ✅ 31,554-byte `.wasm` |
| `python3 -m pytest orchestrator/tests` | ✅ 27 passed |
| `python3 orchestrator/graph.py --demo-bug` | ✅ success after 1 self-heal |
| `npm run build` (includes the 62-link check) | ✅ |

Planted mutation tests on UMAT (fibril index, `ALPHA2`, Voigt-pair order, a 1e-9 change to the fibril strain) were all caught.

**Limitations:**
- **Bit-identity:** proven for the native build only. The wasm build uses Rust's bundled libm for `pow` and `ln`, so the last bits may differ.
- **Healer scope:** the built-in healer only repairs off-by-one index faults. Anything else ends as BLOCKED with a report.

## Run it

You need gfortran, Rust with the `wasm32-unknown-unknown` target, wasm-pack, Python 3.10+, and Node 20+. The [`Dockerfile`](Dockerfile) provides all of them.

```sh
cd oracle-harness && cargo test && cargo clippy --all-targets -- -D warnings && wasm-pack build --target web && cd ..
python3 -m pytest orchestrator/tests
python3 orchestrator/graph.py --demo-bug     # writes orchestrator/out/run_log.json
cd web-demo && npm ci && npm run build       # or: npm run dev
```

### Deploying the web demo

GitHub Pages serves the `gh-pages` branch at https://hvmathan.github.io/necrofort/. On every push to `main`, or when run manually, `.github/workflows/pages.yml` builds the wasm and the UI and force-pushes the result to `gh-pages`. To publish by hand, run `npm run build` in `web-demo/` and push the contents of `web-demo/dist/` to `gh-pages`.

## Repository layout

| Path | What |
|---|---|
| `targets/bioumat/` | BioUMAT Fortran 77 source with its MIT license, unmodified |
| `oracle-harness/` | Rust ports, gfortran differential proptests, wasm entrypoints |
| `orchestrator/` | `f77_analyzer.py`, `graph.py`, tests, and the recorded run in `out/` |
| `web-demo/` | The three-tab UI |
| `docs/screenshots/` | Images used in this README |
| `.kiro/` | Steering, spec, hooks |

## License and credits

- **License:** MIT, see [LICENSE](LICENSE).
- **Fortran target:** BioUMAT © 2019 Seyed Shayan Sajjadinia, MIT ([LICENSE](targets/bioumat/LICENSE.md)). If you use the model, please cite the [original paper](https://doi.org/10.1177/0954411919854011).
- **Rust dependencies:** MIT and/or Apache-2.0. `unicode-ident` additionally carries Unicode-3.0 (build time only).
- **Web build tooling:** some dev-only packages use MPL-2.0 (`lightningcss`, needed by Tailwind v4), BlueOak-1.0.0, ISC, and 0BSD. None of them ship in the bundle; the runtime depends only on React (MIT).
- **No ACM TOMS code is used.**
