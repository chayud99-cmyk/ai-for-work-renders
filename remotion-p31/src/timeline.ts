// P31 tokens. Ground is muted forest green #33543A (assigned 8 Dec
// 2026; RGB distances from recent palettes: P28 warm mustard #D2A24A
// 177.8, P29 dusty plum #7A5A7E 98.5, P26 dusty blue #7E9BB5 160.6, P27
// lavender-grey #A89BC0 191.5, P30 deep slate-teal #2F5D5A 33.5 — closest
// of the named set, distinct by hue family: P30 is teal (B=90), P31 is
// forest green (B=58, G-dominant). Older greens: P21 dark green-teal
// #12291F 60.6, P23 muted sage #2E3B33 26.4 (8 videos back).
// (P18 pale teal #D9EFE8, P19 deep sea #0B2233, P20 warm brown #2A1E12,
// P21 dark green-teal #12291F, P22 warm cream #E8CFA0, P23 muted sage
// #2E3B33, P24 slate blue-grey #2B3547, P25 terracotta #6B3325, P26 dusty
// blue #7E9BB5, P27 lavender-grey #A89BC0, P28 warm mustard #D2A24A,
// P29 dusty plum #7A5A7E, P30 deep slate-teal #2F5D5A).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;
// PROVISIONAL duration 425 frames (17.708 s) from take 1 (last word
// 17.12 + 0.58 s tail). MUST be updated if the locked take changes the
// duration, together with build_timeline_p31.py. Root.tsx asserts
// timeline.json duration == this value exactly.
export const DURATION_S = 452 / 24; // LOCKED take 41 (was 425/24 provisional take 1): last word ends 18.24 s + 0.58 s tail = 18.83 s

export const C = {
  bg: "#33543A",
  wallDeep: "#24402B",
  wallDark: "#1B3120",
  floorWood: "#8A6B4A",
  skirting: "#F2EDE3",
  yoyoRed: "#C0392B",
  yoyoYellow: "#F2B705",
  yoyoGreen: "#2E7D32",
  yoyoCream: "#F7F3EA",
  stringWhite: "#F5F0E1",
  discWood: "#A67C52",
  discShade: "#7A5A38",
  spinArrow: "#7ED07E",
  spinLine: "#BFE3FF",
  stopwatchFace: "#F7F3EA",
  stopwatchRim: "#2B2B2B",
  ink: "#1E2A1E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
  windowWarm: "#FFE9B8",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; take?: number; provisional?: boolean; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookX?: number };
export type P31Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline_p31.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "throw", "hook_end",
  "payoff_w", "payoff_end",
  "wind_w", "wind_end",
  "number_w", "throw2", "number_end",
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
