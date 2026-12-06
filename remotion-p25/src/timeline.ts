// P25 tokens. Ground is warm terracotta brick #6B3325 (kitchen wall) — FRESH
// (P18 pale teal #D9EFE8, P19 deep sea #0B2233, P20 warm brown #2A1E12,
// P21 dark green-teal #12291F, P22 warm cream #E8CFA0, P23 muted sage
// #2E3B33, P24 slate blue-grey #2B3547). No webfonts: the runner has no
// guarantee of Urbanist/DM Mono, so the stack is system sans-serif
// (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;

export const C = {
  bg: "#6B3325",
  wallDark: "#3A1C12",
  counterSlate: "#2E2A26",
  counterEdge: "#1F1C19",
  tileCream: "#EFE3C8",
  tileGrout: "#C9B892",
  steel: "#D8DCE2",
  steelDark: "#9AA0A8",
  steelRim: "#B9BFC7",
  handleBlack: "#1E1C1A",
  valveBlack: "#17161A",
  flameBlue: "#3A86FF",
  flameBlueDeep: "#2E6BFF",
  flameBlueLight: "#8FBFFF",
  boilBlue: "#7FB2D9",
  steamWhite: "#FFFFFF",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
  prestoOrange: "#E85D04",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookX?: number };
export type P25Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "payoff_w", "payoff_end",
  "lock_w", "lock_end",
  "number_w", "number_end",
  "hotter_w", "hotter_end",
  "example_w", "example_end",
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
