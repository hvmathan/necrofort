// Build-time check: every Fortran <-> Rust link in src/resurrection/links.json
// must resolve against the real targets/bioumat source and oracle-harness/src/lib.rs.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveRoutine } from "../src/resurrection/core.js";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const split = (p) => readFileSync(join(repo, p), "utf8").replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");

const fortran = split("targets/bioumat/SUBROUTINES.FOR");
const rust = split("oracle-harness/src/lib.rs");
const spec = JSON.parse(readFileSync(join(repo, "orchestrator/out/spec.json"), "utf8"));
const links = JSON.parse(readFileSync(join(here, "..", "src/resurrection/links.json"), "utf8"));

let failed = 0;
let count = 0;
for (const unit of spec.units) {
  const entry = links[unit.name];
  if (!entry) {
    console.error(`no links.json entry for ${unit.name}`);
    failed++;
    continue;
  }
  try {
    const { links: resolved } = resolveRoutine(entry, fortran, [unit.line_start, unit.line_end], rust);
    count += resolved.length;
  } catch (e) {
    console.error(`${unit.name}: ${e.message}`);
    failed++;
  }
}
if (failed) process.exit(1);
console.log(`resurrection links ok: ${count} links across ${spec.units.length} units`);
