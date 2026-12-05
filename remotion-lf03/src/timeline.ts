// LF03 tokens. Ground is a full sky ramp: bright blue #2E6FD8 at the
// surface deepening to black #050A14 in space (the video IS the ramp).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1920;
export const H = 1080;
export const FPS = 24;

export const C = {
  sky: "#2E6FD8",
  skyLight: "#7FB2FF",
  skyDeep: "#1B4F9C",
  skyViolet: "#3B2A6B",
  night: "#0B1E33",
  space: "#050A14",
  sunWhite: "#FFF6E0",
  sunOrange: "#E8722A",
  sunsetRed: "#C0392B",
  earthBlue: "#2E6FD8",
  earthGreen: "#3E9B4F",
  atmosphere: "#7FB2FF",
  molecule: "#FFFFFF",
  rayBlue: "#3A86FF",
  cloudWhite: "#FFFFFF",
  rock: "#6B7280",
  rockDark: "#4B5563",
  snow: "#FFFFFF",
  planeWhite: "#F2F2F2",
  planeBlue: "#2E6FD8",
  rocketWhite: "#F2F2F2",
  flame: "#FF8C1A",
  issSilver: "#C0C8D0",
  panelBlue: "#3A6FD8",  // brightened: #1B3A6B was invisible against black space
  ground: "#2E5E3A",
  sea: "#1B6FA8",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type LF03Props = { tl: Timeline };

// Must equal the anchor names in build_timeline_lf03.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_mid", "hook_end",
  "paradox_w", "sunbeam_w", "thick_w", "thin1_w", "black1_w", "climb0_w",
  "bab2_w", "sealevel_w", "column_w", "climb1_w", "exponent_w", "scale_w",
  "half_w", "elev11_w", "elev20_w", "vanish_w", "fade_w",
  "everest_w", "third_w", "oxygen_w", "darksky_w", "blue3_w", "third2_w",
  "black2_w", "climbview_w", "proof_w", "thin3_w",
  "plane_w", "temp_w", "window_w", "cloud_w", "darkabove_w",
  "threequarter_w", "pile_w", "tropo_w",
  "armstrong_w", "boil_w", "suit_w", "stars_w", "thirty_w", "onepercent_w",
  "ninetynine_w", "black5_w", "strato_w",
  "baum_w", "fall_w", "speed_w", "mach_w", "curve_w", "empty_w",
  "record_w", "para_w",
  "karman_w", "nowings_w", "iss_w", "orbit_w", "seasky_w",
  "recap_w", "climb_w", "sub_w", "tease_w", "end_last",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
