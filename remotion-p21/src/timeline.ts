// P21 tokens. Ground is dark green-teal #12291F — FRESH (P20 warm brown
// #2A1E12, P19 deep sea #0B2233, P18 pale teal #D9EFE8; this is a kitchen
// counter, not a water tank). No webfonts: the runner has no guarantee of
// Urbanist/DM Mono, so the stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;

export const C = {
  bg: "#12291F",
  counter: "#1B3A2C",
  enamel: "#E8ECEE",
  enamelDark: "#C9CCD4",
  doorGlass: "#0E0E10",
  panelBlack: "#14161A",
  displayGreen: "#2BFF7A",
  buttonGrey: "#C9CCD4",
  steelDark: "#2A2E33",
  cavity: "#3F454B",
  turntable: "#CFE8FF",
  plateWhite: "#F2F0EB",
  foodOrange: "#C67A2E",
  foodDark: "#A85F1F",
  moleculeRed: "#E5484D",
  moleculeWhite: "#F5F5F5",
  waveAmber: "#FFB020",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookZ?: number };
export type P21Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "door_w", "plate_lift",
  "waves_w", "big_w", "number_end",
  "plate_w", "plate_end",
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
