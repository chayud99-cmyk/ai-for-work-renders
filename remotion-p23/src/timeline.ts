// P23 tokens. Ground is muted sage #2E3B33 (dining-room wall) — FRESH
// (P18 pale teal #D9EFE8, P19 deep sea #0B2233, P20 warm brown #2A1E12,
// P21 dark green-teal #12291F). No webfonts: the runner has no guarantee of
// Urbanist/DM Mono, so the stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;

export const C = {
  bg: "#2E3B33",
  wallDark: "#1A2620",
  tableWood: "#6B4A2F",
  tableWoodDark: "#54371F",
  waxCream: "#F2EAD8",
  waxPool: "#FBF6E8",
  saucerWhite: "#F2F0EB",
  wickDark: "#2A2018",
  flameYellow: "#FF9E00",
  flameOrange: "#FF8C00",
  flameBlue: "#3A86FF",
  flameBlueDeep: "#2E6BFF",
  sootEmber: "#FF5A00",
  oxygenBlue: "#BFE0FF",
  matchRed: "#A83226",
  matchStripe: "#F2EFE6",
  steelDark: "#2A2E33",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookZ?: number };
export type P23Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "payoff_w", "payoff_end",
  "blue_w", "yellow_w",
  "number_w", "number_end",
  "trans_w", "trans_end",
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
