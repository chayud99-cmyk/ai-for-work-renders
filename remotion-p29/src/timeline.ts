// P29 tokens. Ground is dusty plum #7A5A7E (coordinator decision 8 Dec
// 2026: the package's original warm ochre #C08A2C is too close to Part
// 28's warm mustard #D2A24A for two videos in the same slate — background
// changed to a clearly distinct family; everything else stays as written).
// (P18 pale teal #D9EFE8, P19 deep sea #0B2233, P20 warm brown #2A1E12,
// P21 dark green-teal #12291F, P22 warm cream #E8CFA0, P23 muted sage
// #2E3B33, P24 slate blue-grey #2B3547, P25 terracotta #6B3325, P26 dusty
// blue #7E9BB5, P27 lavender-grey #A89BC0, P28 warm mustard #D2A24A).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;
// Final duration from take 34 (last word 21.92 + 0.58 s tail; P27 v2
// precedent tail 0.59 s): 540 frames. MUST be updated if the final take
// changes the duration, together with build_timeline_p29.py DURATION_S.
export const DURATION_S = 22.5;

export const C = {
  bg: "#7A5A7E",
  wallDeep: "#5C4360",
  wallDark: "#4A3550",
  floorWood: "#8A6B4A",
  skirting: "#F2EDE3",
  paperWhite: "#F7F3EA",
  paperShade: "#D9D2C0",
  paperCrease: "#8A8378",
  tapeYellow: "#F2B705",
  tapeRed: "#C0271B",
  airflow: "#BFE3FF",
  liftArrow: "#7ED07E",
  fingerSkin: "#E8B98A",
  fingerShade: "#C99A6B",
  nail: "#F2D8CC",
  sleeve: "#3E5450",
  ink: "#241A2E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
  windowWarm: "#FFE9B8",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; take?: number; provisional?: boolean; anchors: Anch; words: TWord[] };
export type CamOverride = { angle: number; dist?: number; y?: number; lookY?: number; lookX?: number };
export type P29Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline_p29.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "launch", "hook_end",
  "payoff_w", "payoff_end",
  "lift_w", "lift_end",
  "ball_w", "ball_pickup", "ball_drop2", "ball_end",
  "number_w", "number_end",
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
