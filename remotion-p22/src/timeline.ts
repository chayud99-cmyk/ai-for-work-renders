// P22 tokens. Ground is warm cream kitchen #E8CFA0 — FRESH (P21 dark
// green-teal #12291F, P20 warm brown #2A1E12, P19 deep sea #0B2233, P18 pale
// teal #D9EFE8; this is the soda-probe kitchen backdrop, not a water tank).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;

export const C = {
  bg: "#E8CFA0",
  wall: "#F7EAD0",
  table: "#57300F",
  petGreen: "#1E7A46",
  capRed: "#C0272D",
  labelWhite: "#FBF7EE",
  labelAmber: "#E8A020",
  sodaAmber: "#A8641A",
  foamWhite: "#FFFFFF",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookZ?: number };
export type P22Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline.py SPEC (chronological).
export const REQUIRED: string[] = [
  "hook_start", "shake_w", "hook_end",
  "spray_w",
  "number_w", "number_end",
  "bubble_w", "bubble_end",
  "open_w", "open_end",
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
