// P20 tokens. Ground is warm dark amber-brown #2A1E12 — FRESH (P19 deep sea
// #0B2233, P18 pale teal #D9EFE8; this is a tabletop, not a water tank).
// No webfonts: the runner has no guarantee of Urbanist/DM Mono, so the
// stack is system sans-serif (DejaVu Sans on ubuntu-24.04).
export const W = 1080;
export const H = 1920;
export const FPS = 24;

export const C = {
  bg: "#2A1E12",
  table: "#6B4A2F",
  floor: "#1E150C",
  comb: "#1A1A1A",
  combEdge: "#333333",
  hair: "#4A2E1A",
  hairStrand: "#5C3A22",
  hairDark: "#33200F",
  hairLight: "#7A4E2C",
  hairDeep: "#241608",
  paper: "#FFFFFF",
  paperTop: "#F8F4E8", // realism round 2: bit top face — warm off-white, not pure white
  paperShade: "#D8D0B8", // realism round 2: bit folded face — darker warm grey
  chargeBlue: "#66AAFF",
  chargePlus: "#FFD76A",
  ink: "#10202E",
  pillWhite: "#FFFFFF",
  amber: "#FFB020",
} as const;

export const FONT_S = "Arial, Helvetica, 'DejaVu Sans', sans-serif";
export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type P20Props = { tl: Timeline };

// Must equal the anchor names in build_timeline.py SPEC.
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "rub_w", "rub_start", "rub_end", "bits_stick",
  "lift_w", "lift_end",
  "charge_w", "big_w", "number_end", "dense_end",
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
