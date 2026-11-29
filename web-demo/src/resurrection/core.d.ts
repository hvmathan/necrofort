export type Anchor = string | [string, string] | null;

export interface LinkSpec {
  f: Anchor;
  r: Anchor;
  note: string;
  kind?: "port" | "new" | "gone" | "quirk";
}

export interface RoutineSpec {
  rust: string[];
  epitaph: string;
  exactness?: string;
  causes: string[];
  procedure: string[];
  links: LinkSpec[];
}

export interface ResolvedLink {
  note: string;
  kind: "port" | "new" | "gone" | "quirk";
  /** 0-based inclusive range in the whole Fortran file. */
  f: [number, number] | null;
  /** 0-based inclusive range in the Rust snippet. */
  r: [number, number] | null;
}

export interface Snippet {
  lines: string[];
  /** 1-based lib.rs line for each snippet line (0 for separators). */
  origin: number[];
}

export function rustSnippet(rustLines: string[], items: string[]): Snippet;
export function findAnchor(lines: string[], anchor: string, from: number, to: number): number;
export function resolveRange(lines: string[], spec: Anchor, from: number, to: number): [number, number] | null;
export function resolveRoutine(
  entry: RoutineSpec,
  fortranLines: string[],
  range: [number, number],
  rustLines: string[],
): { snippet: Snippet; links: ResolvedLink[] };
