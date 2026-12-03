export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type P18Props = { tl: Timeline };

// Must equal the anchor names in build_timeline.py SPEC (build_timeline.py checks this on every run).
export const REQUIRED: string[] = [
  "hook_start", "hook_end",
  "cold_w", "cold_land",
  "hot_w", "hot_stuck", "hot_settle",
  "alpha_w", "alpha_end",
  "size_w", "size_end",
  "grow_w", "grow_end",
  "tight_w", "tight_end",
  "cool_w", "cool_land",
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
