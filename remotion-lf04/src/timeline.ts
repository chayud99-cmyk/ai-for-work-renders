// LF04 tokens. Golden-hour canyon: warm terracotta cliffs #B4552D under a
// teal-blue sky, low sun, sandy floor. Fresh palette vs LF01/LF02/LF03 and
// P20-P25 (no sky ramp, no dark space, no microwave white).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1920;
export const H = 1080;
export const FPS = 24;

export const C = {
  skyTeal: "#3E8FA8",
  skyTealLight: "#8FC3D4",
  skyWarm: "#E8B04B",
  skyDusk: "#2A5A74",
  night: "#0B1E33",
  nightSky: "#12283F",
  sunWhite: "#FFF3D6",
  sunOrange: "#E8722A",
  cliff: "#B4552D",
  cliffDark: "#8A3E20",
  cliffLight: "#D97B4A",
  rock: "#7A5A48",
  rockDark: "#5A4034",
  ground: "#C98A4B",
  groundDark: "#A66A33",
  personSkin: "#C98A5E",
  personShirt: "#2E6FD8",
  personPants: "#2A2A33",
  roomWall: "#E8DCC8",
  roomFloor: "#8A6A4A",
  bathTile: "#BFE0E8",
  bathTileDark: "#8FB8C4",
  curtain: "#7A3A5B",
  curtainDark: "#5E2A46",
  foam: "#E8E0D0",
  foamDark: "#C4B8A0",
  hallWood: "#6B4A2F",
  hallWall: "#3A2A22",
  seat: "#8A2A2A",
  sea: "#1B6FA8",
  seaDeep: "#0E3A5C",
  seaBed: "#6B5A3E",
  shipWhite: "#F2F2F2",
  shipRed: "#C0392B",
  batDark: "#1A1A22",
  moon: "#F2EED8",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
  ringGold: "#FFD24A",
  ringTeal: "#7FE3FF",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type LF04Props = { tl: Timeline };

// Must equal the anchor names in build_timeline_lf04.py SPEC.
export const REQUIRED: string[] = [
  "bab0_w", "return_w", "hook_end",
  "bab1_w", "shake_w", "ripple_w", "speed343_w", "noair_w", "vacuum_w", "hearing_w", "below_w",
  "bab2_w", "reflect_w", "hard_w", "soft_w", "angle_w", "cliff_w", "curtain_w", "why_w", "stiff_w", "loose_w",
  "bab3_w", "room02_w", "merge_w", "bathroom_w", "bedroom_w",
  "bab4_w", "persist_w", "speed343b_w", "calc_w", "seventeen_w", "far34_w", "city_w", "buildings_w", "citygaung_w",
  "bab5_w", "cousin_w", "echo1_w", "reverb1_w", "hall_w", "key_w", "concert_w", "shortreverb_w",
  "bab6_w", "sea1500_w", "depth_w", "sonar_w", "bat_w", "doctor_w", "dolphin_w",
  "bab7_w", "shoutback_w", "recap_w", "threevals_w", "sub_w", "cta_w", "tease_w", "end_last",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
