// P27 tokens. Ground is lavender-grey #A89BC0 (kitchen wall) — FRESH
// (P18 pale teal #D9EFE8, P19 deep sea #0B2233, P20 warm brown #2A1E12,
// P21 dark green-teal #12291F, P22 warm cream #E8CFA0, P23 muted sage
// #2E3B33, P24 slate blue-grey #2B3547, P25 terracotta #6B3325, P26 dusty
// blue #7E9BB5). No webfonts: the runner has no guarantee of Urbanist/DM
// Mono, so the stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;

export const C = {
  bg: "#A89BC0",
  wallDark: "#7E7194",
  wallDeep: "#5D5470",
  counterWood: "#8A6B4A",
  counterEdge: "#6B4A2F",
  ketchupRed: "#C0271B",
  ketchupDeep: "#8F1A12",
  ketchupBright: "#E0402E",
  milkWhite: "#F7F3EA",
  milkShade: "#D9D2C0",
  bottleGlass: "#E8E0D0",
  capWhite: "#F2F0EB",
  labelCream: "#F5EEDC",
  friesGold: "#F2B705",
  friesDeep: "#D18E04",
  plateWhite: "#FBFAF7",
  gaugeFace: "#FFF8E7",
  gaugeRed: "#C0271B",
  gaugeGreen: "#2E7D32",
  fingerSkin: "#E8B98A",
  fingerShade: "#C99A6B",
  ink: "#241A2E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
  windowWarm: "#FFE9B8",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookX?: number };
export type P27Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline_p27.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "contrast_w", "contrast_end",
  "explain_w", "explain_end",
  "gauge_w", "gauge_end",
  "network_w", "network_end",
  "gush_w", "gush_end",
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
