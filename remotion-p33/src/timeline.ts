// P33 tokens. Ground is warm amber #B96A3B (assigned 9 Dec 2026;
// RGB distances from recent palettes: P30 deep slate-teal #2F5D5A 142,
// P31 muted forest green #33543A 136, P28 warm mustard #D2A24A 63,
// P25 terracotta #6B3325 98, P29 dusty plum #7A5A7E 93, P26 dusty blue
// #7E9BB5 144, P27 lavender-grey #A89BC0 143. Closest is P28 mustard
// (63) — distinct by hue: P28 is yellow-dominant (G=162), P33 is
// orange-red-dominant (R=185, G=106). Older palettes: P18 pale teal
// #D9EFE8, P19 deep sea #0B2233, P20 warm brown #2A1E12, P21 dark
// green-teal #12291F, P22 warm cream #E8CFA0, P23 muted sage #2E3B33,
// P24 slate blue-grey #2B3547.
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;
// PROVISIONAL duration 492 frames (20.5 s) — ESTIMATED anchors from the
// 46-word narration at ~2.3 w/s (last word ~19.85 + 0.58 s tail). NO TTS
// TAKE EXISTS YET (both Gemini keys 429 on 9 Dec 2026 ~07:55 WIB) — these
// anchors are ESTIMATES for stills-gating only and MUST be replaced by
// build_timeline_p33.py on the LOCKED take, together with DURATION_S
// here. Root.tsx asserts timeline.json duration == this value exactly.
export const DURATION_S = 473 / 24;

export const C = {
  bg: "#B96A3B",
  wallDeep: "#8A4E28",
  wallDark: "#5C3418",
  floorWood: "#8A6B4A",
  skirting: "#F2EDE3",
  fanCream: "#EDE6DA",
  fanDark: "#2B2B2B",
  bladeDark: "#3A3A3A",
  motorDark: "#4A4A4A",
  poleCream: "#D8D2C4",
  baseDark: "#3A3230",
  airflow: "#BFE3FF",
  droplet: "#7FC8E8",
  vapour: "#FFFFFF",
  heatOrange: "#FF7A2A",
  heatGlow: "#FF9A3C",
  ink: "#1E2A1E",
  pillWhite: "#FFFFFF",
  numberWhite: "#FFFFFF",
  windowWarm: "#FFE9B8",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; take?: number; provisional?: boolean; estimated?: boolean; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookX?: number };
export type P33Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline_p33.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "payoff_w", "payoff_end",
  "mech_w", "mech_end",
  "number_w", "number_end",
  "motor_w", "motor_end",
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
