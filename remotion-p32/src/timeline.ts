// P32 tokens. Ground is warm caramel brown #8A5A33 (kitchen wall,
// assigned 9 Dec 2026; RGB distances from recent palettes: P28 warm
// mustard #D2A24A 104.4, P29 dusty plum #7A5A7E 76.7, P30 deep slate-teal
// #2F5D5A 99.1, P31 muted forest green #33543A 87.5, P27 lavender-grey
// #A89BC0 158.1 — all clearly distinct; closest is P25 terracotta
// #6B3325 51.7 (7 videos back, outside the 5-video window; P32 is
// lighter and more amber than P25's dark red-brown).
// (P18 pale teal #D9EFE8, P19 deep sea #0B2233, P20 warm brown #2A1E12,
// P21 dark green-teal #12291F, P22 warm cream #E8CFA0, P23 muted sage
// #2E3B33, P24 slate blue-grey #2B3547, P25 terracotta #6B3325, P26 dusty
// blue #7E9BB5, P27 lavender-grey #A89BC0, P28 warm mustard #D2A24A,
// P29 dusty plum #7A5A7E, P30 deep slate-teal #2F5D5A, P31 muted forest
// green #33543A).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;
// LOCKED duration from take 14 (restructured, 9 Dec 2026: last word
// 18.16 + 0.58 s tail = 18.75 s -> 450 frames). Root.tsx asserts
// timeline.json duration == this value exactly.
export const DURATION_S = 450 / 24; // LOCKED take 14 (restructured), 9 Dec 2026

export const C = {
  bg: "#8A5A33",
  wallDeep: "#6E4525",
  wallDark: "#54341C",
  floorWood: "#8A6B4A",
  skirting: "#F2EDE3",
  steel: "#C8CDD2",
  steelDark: "#8E959C",
  spoonWood: "#B08A5A",
  spoonWoodDark: "#7A5A38",
  coldBlue: "#6EC6FF",
  warmGlow: "#FFB020",
  ink: "#2A1E12",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
  windowWarm: "#FFE9B8",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; take?: number; provisional?: boolean; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookX?: number };
export type P32Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline_p32.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "payoff_w", "payoff_end",
  "mech_w", "mech_end",
  "number_w", "number_end",
  "number_phrase_w", "number_phrase_end",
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
