// LF05 tokens. Storm-grey sky #6E7B8A + sunlit rain wall + green field,
// low warm sun behind the viewer. Fresh palette vs LF01/LF02 (blue sky),
// LF03 (darkening sky) and LF04 (golden canyon). Rainbow spectrum: red
// OUTSIDE, violet INSIDE — verified against the double-rainbow reference
// photos (work/refs/double-alaskan-rainbow.jpg, regenbogen-lipno.jpg).
// The raindrop is a true SPHERE (small drops <~1 mm are near-spherical),
// never a teardrop. No webfonts: the runner has no guarantee of
// Urbanist/DM Mono, so the stack is system sans-serif (DejaVu Sans on
// ubuntu-24.04).
export const W = 1920;
export const H = 1080;
export const FPS = 24;

export const C = {
  skyStorm: "#6E7B8A",
  skyStormLight: "#93A3B0",
  skyStormDark: "#4E5D6A",
  skyDusk: "#3A4753",
  night: "#0B1E33",
  nightSky: "#12283F",
  sunWhite: "#FFF3D6",
  sunGold: "#FFC94D",
  sunOrange: "#E8722A",
  field: "#4E8A3C",
  fieldDark: "#3A6E2E",
  fieldLight: "#6FA85A",
  rainWall: "#7E93A8",
  rainWallLight: "#A8BCCB",
  drop: "#BFE0F0",
  dropDeep: "#7FB8D8",
  personSkin: "#C98A5E",
  personShirt: "#2E6FD8",
  personPants: "#2A2A33",
  personShirt2: "#C0392B",
  planeWhite: "#F2F2F2",
  planeGrey: "#8A94A0",
  moon: "#F2EED8",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
  // Rainbow spectrum, outer -> inner (red outside, violet inside).
  bowRed: "#E8382A",
  bowOrange: "#F07A1E",
  bowYellow: "#F5C518",
  bowGreen: "#3AA845",
  bowBlue: "#2E6FD8",
  bowIndigo: "#4B3FA0",
  bowViolet: "#7A3FA0",
  rayWhite: "#FFF8E0",
  rayGold: "#FFD24A",
  ringTeal: "#7FE3FF",
} as const;

// Spectrum in order outer -> inner (index 0 = red, outermost).
export const SPECTRUM = [C.bowRed, C.bowOrange, C.bowYellow, C.bowGreen, C.bowBlue, C.bowIndigo, C.bowViolet] as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type LF05Props = { tl: Timeline };

// Must equal the anchor names in build_timeline_lf05.py SPEC.
export const REQUIRED: string[] = [
  "hook_w", "circle_w", "why42_w",
  "bab1_w", "cond1_w", "cond2_w", "cond3_w", "noon_w", "magrib_w", "back_w", "measure_w", "fist_w", "fist4_w",
  "bab2_w", "drop_w", "mm_w", "slow_w", "speed300_w", "wall_w", "refract_w", "colors_w", "newton_w", "prism_w",
  "bab3_w", "cool_w", "spread_w", "angle42_w", "shadow_w", "imagine_w", "middle_w", "edge_w", "pileup_w", "curious_w", "year1307_w", "descartes_w", "year1637_w", "red42_w", "precise42_w", "same_w",
  "bab4_w", "secondary_w", "double_w", "angle51_w", "dim_w", "bright_w", "alexander_w", "darkband_w", "look_w",
  "bab5_w", "circlefull_w", "horizon_w", "sunset_w", "airplane_w", "moonbow_w", "mooncond_w", "ownbow_w", "eachown_w",
  "penutup_w", "exact42_w", "turn_w", "cta_w", "end_last",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
