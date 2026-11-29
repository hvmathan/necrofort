// Shared by the app (via core.d.ts) and scripts/check-links.mjs, so the
// Fortran <-> Rust links are validated at build time with the same logic the UI uses.

/**
 * Concatenates whole Rust items (fn / impl / struct / const) from lib.rs.
 * Each item starts at a line beginning with its prefix, includes `#[...]`
 * attribute lines directly above it, and ends at its closing brace (or `;`).
 */
export function rustSnippet(rustLines, items) {
  const lines = [];
  const origin = [];
  for (const item of items) {
    const at = rustLines.findIndex((l) => l.startsWith(item));
    if (at < 0) throw new Error(`Rust item not found in lib.rs: ${item}`);
    let start = at;
    while (start > 0 && rustLines[start - 1].startsWith("#[")) start--;
    let depth = 0;
    let seen = false;
    let end = -1;
    for (let i = at; i < rustLines.length; i++) {
      const code = rustLines[i].split("//")[0];
      for (const ch of code) {
        if (ch === "{") {
          depth++;
          seen = true;
        } else if (ch === "}") depth--;
      }
      if ((seen && depth === 0) || (!seen && code.trimEnd().endsWith(";"))) {
        end = i;
        break;
      }
    }
    if (end < 0) throw new Error(`unterminated Rust item: ${item}`);
    if (lines.length) {
      lines.push("");
      origin.push(0);
    }
    for (let i = start; i <= end; i++) {
      lines.push(rustLines[i]);
      origin.push(i + 1);
    }
  }
  return { lines, origin };
}

/**
 * Index of the line matching `anchor` in lines[from..to].
 * `=text` matches a whole trimmed line; a `#n` suffix picks the n-th match.
 */
export function findAnchor(lines, anchor, from, to) {
  let text = anchor;
  let nth = 1;
  const m = /#(\d+)$/.exec(text);
  if (m) {
    nth = Number(m[1]);
    text = text.slice(0, m.index);
  }
  const exact = text.startsWith("=");
  if (exact) text = text.slice(1);
  let seen = 0;
  for (let i = from; i <= to && i < lines.length; i++) {
    const hit = exact ? lines[i].trim() === text : lines[i].includes(text);
    if (hit && ++seen === nth) return i;
  }
  return -1;
}

/** Resolves `"start"` or `["start", "end"]` to an inclusive [i, j] line range, or null. */
export function resolveRange(lines, spec, from, to) {
  if (!spec) return null;
  const [s, e] = Array.isArray(spec) ? spec : [spec, null];
  const i = findAnchor(lines, s, from, to);
  if (i < 0) throw new Error(`anchor not found: ${JSON.stringify(s)}`);
  if (!e) return [i, i];
  const j = findAnchor(lines, e, i, to);
  if (j < 0) throw new Error(`end anchor not found after ${JSON.stringify(s)}: ${JSON.stringify(e)}`);
  return [i, j];
}

/**
 * Resolves every link of one routine.
 * fortranLines: whole source; range: 1-based [start, end] of the unit.
 */
export function resolveRoutine(entry, fortranLines, range, rustLines) {
  const snippet = rustSnippet(rustLines, entry.rust);
  const from = range[0] - 1;
  const to = range[1] - 1;
  const links = entry.links.map((l) => ({
    note: l.note,
    kind: l.kind ?? (l.r ? (l.f ? "port" : "new") : "gone"),
    f: resolveRange(fortranLines, l.f, from, to),
    r: resolveRange(snippet.lines, l.r, 0, snippet.lines.length - 1),
  }));
  return { snippet, links };
}
