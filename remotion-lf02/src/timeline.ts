// LF02 tokens. Ground is sky blue #2E6FD8 (package §4 thumbnail) — FRESH
// (LF01 krem #FFF8E7; Part 19 deep sea #0B2233; Part 18 pale teal #D9EFE8).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1920;
export const H = 1080;
export const FPS = 24;

export const C = {
  sky: "#2E6FD8",
  skyLight: "#7FB2FF",
  skyDeep: "#1B4F9C",
  sunWhite: "#FFF6E0",
  sunOrange: "#E8722A",
  sunsetRed: "#C0392B",
  earthBlue: "#2E6FD8",
  earthGreen: "#3E9B4F",
  atmosphere: "#7FB2FF",
  molecule: "#FFFFFF",
  rayBlue: "#3A86FF",
  rayRed: "#FF5A3C",
  rayViolet: "#8B5CF6",
  cloudWhite: "#FFFFFF",
  marsRust: "#B5533C",
  marsDust: "#D8A05A",
  marsSky: "#C98A4B",
  ground: "#2E5E3A",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
  night: "#0B1E33",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type LF02Props = { tl: Timeline };

// Must equal the anchor names in build_timeline_lf02.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_mid", "hook_end",
  "paradox_w", "notsun_w", "evenblue_w", "sunbeam_w", "earth_w",
  "molecule_w", "scatter_w",
  "sunwhite_w", "iss_w", "spectrum_w", "markers_w", "rayleigh_w",
  "formula_w", "div_w", "pow4_w", "blue59_w", "redfan_w", "molescale_w",
  "violet_w", "violet94_w", "sunviolet_w", "eye_w", "ozone_w",
  "noon_w", "horizon_w", "bluegone_w", "onerule_w",
  "cloud_w", "mie_w", "mars_w", "marsset_w", "flip_w",
  "close_w", "formula2_w", "sub_w", "tease_w", "end_last",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
