export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type S36Props = { tl: Timeline };

// Must equal the anchor names in build_timeline.py SPEC (build_timeline.py checks this on every run).
export const REQUIRED: string[] = [
  "hook_start", "cv_w", "teal_w", "flip_w", "timer_start", "guess_w", "hook_end",
  "teal_open", "target_w", "field_open",
  "type_start", "type_end", "save_click", "title_lands",
  "summary_w", "suggest_click", "options_w", "option_pick",
  "review_w", "save2_click",
  "credits_w", "recap_w", "recap_end",
  "sub_w", "sub_click", "next_start",
  "nt_teal", "nt_ai", "nt_professional", "nt_summary", "nt_for", "nt_job", "nt_seekers", "nt_six", "nt_steps", "end_last",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
