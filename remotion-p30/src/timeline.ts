// P30 tokens. Ground is deep slate-teal #2F5D5A (assigned 8 Dec 2026;
// distinct-family check vs the full palette ledger — P18 pale teal
// #D9EFE8, P19 deep sea #0B2233, P20 warm brown #2A1E12, P21 dark
// green-teal #12291F, P22 warm cream #E8CFA0, P23 muted sage #2E3B33,
// P24 slate blue-grey #2B3547, P25 terracotta #6B3325, P26 dusty blue
// #7E9BB5, P27 lavender-grey #A89BC0, P28 warm mustard #D2A24A, P29
// dusty plum #7A5A7E: #2F5D5A is a saturated mid slate-teal — clearly
// lighter and bluer than P21's near-black green-teal and P23's grey
// sage, darker/saturated vs P18's pale teal; no clash with P28/P29).
// (P18 pale teal #D9EFE8, P19 deep sea #0B2233, P20 warm brown #2A1E12,
// P21 dark green-teal #12291F, P22 warm cream #E8CFA0, P23 muted sage
// #2E3B33, P24 slate blue-grey #2B3547, P25 terracotta #6B3325, P26 dusty
// blue #7E9BB5, P27 lavender-grey #A89BC0, P28 warm mustard #D2A24A,
// P29 dusty plum #7A5A7E).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;
// Final duration from take 13 (last word 18.36 + 0.64 s tail; P27 v2
// precedent tail 0.59 s, P29 0.58 s): 456 frames. MUST be updated if the
// final take changes the duration, together with build_timeline_p30.py
// DURATION_S.
export const DURATION_S = 19.0;

export const C = {
  bg: "#2F5D5A",
  wallDeep: "#234543",
  wallDark: "#1B3533",
  floorWood: "#8A6B4A",
  skirting: "#F2EDE3",
  benchWood: "#6B4A2F",
  plankWood: "#A67C4E",
  steelHead: "#C8CCD2",
  steelDark: "#8A8F96",
  handleWood: "#B98A56",
  gripDark: "#8A6B42",
  nailSteel: "#B9BEC6",
  nailHot: "#FF6A00",
  nailGlow: "#FF8C1A",
  thermoRed: "#D21F1F",
  thermoGlass: "#CFE8EF",
  heatParticle: "#FFB347",
  spark: "#FFE9A8",
  ink: "#1E2A28",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
  windowWarm: "#FFE9B8",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; take?: number; provisional?: boolean; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookX?: number };
export type P30Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline_p30.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hit1", "hook_end",
  "payoff_w", "hit2", "payoff_end",
  "mech_w", "hit3", "mech_end",
  "number_w", "number_end",
  "energy_w", "energy_end",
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
