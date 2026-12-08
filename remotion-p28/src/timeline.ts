// P28 tokens. Background warm mustard #D2A24A (package §B — fresh vs
// P18-P27 + P29 dusty plum #7A5A7E; P29 changed its ochre to plum precisely
// to stay distinct from P28's mustard in the same slate).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;
// LOCKED duration from take 2 (last word 23.74 + 0.51 s tail):
// 582 frames. MUST be updated if the final take changes the duration,
// together with build_timeline_p28.py DURATION_S.
export const DURATION_S = 24.25;

export const C = {
  bg: "#D2A24A",
  wallDeep: "#A67C2E",
  wallDark: "#8A6A28",
  floorWood: "#8A6B4A",
  skirting: "#F2EDE3",
  woodLight: "#D9A85C",
  woodCream: "#F2E6C8",
  woodOrange: "#E07840",
  stripeGreen: "#1E7A5A",
  stripeRed: "#C0392B",
  stripeCream: "#F7F3EA",
  metalTip: "#C8CCD2",
  arrowTeal: "#19B5A6",
  tipGlow: "#FF8C1A",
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
export type P28Props = {
  tl: Timeline;
  // Verification-only camera override (side/broadside gate stills).
  // Absent in the video render — the video orbit is then used unchanged.
  cam?: CamOverride;
};

// Must equal the anchor names in build_timeline_p28.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "payoff_w", "payoff_end",
  "mech_w", "mech_end",
  "friction_w", "friction_end",
  "wobble_w", "wobble_end",
  "record_w", "record_end",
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
