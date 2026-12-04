// P19 tokens. Ground is deep sea #0B2233 — FRESH (P18 pale teal #D9EFE8,
// pilot #0d1117 dark studio; this is a water tank, not a tabletop).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;

export const C = {
  bg: "#0B2233",
  water: "#2F7FC9",
  surface: "#7CC4FF",
  glass: "#CFE8FF",
  tankFrame: "#3A4753",
  floor: "#16242E",
  steel: "#C9CCD4",
  steelDark: "#8A8F99",
  hullWhite: "#E8ECF0",
  funnel: "#D98A2B",
  airPocket: "#BFE3FF",
  coinEdge: "#9AA0AA",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type P19Props = { tl: Timeline };

// Must equal the anchor names in build_timeline.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "coin_w", "coin_land",
  "ship_w", "ship_float",
  "steel_w", "steel_end", "dense_end",
  "hull_w", "hull_end",
  "light_end",
  "cta_w", "end_last",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
