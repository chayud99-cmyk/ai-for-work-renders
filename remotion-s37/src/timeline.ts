export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type S37Props = { tl: Timeline };

// Must equal the anchor names in build_timeline.py SPEC (build_timeline.py checks this on every run).
export const REQUIRED: string[] = [
  "hook_start", "stamp", "improve_hl", "hook_five", "claim_w", "lose_w", "hook_end",
  "open_w", "select_click", "improve_click",
  "suggest1", "suggest2", "suggest3",
  "audit_start", "metric_w", "metric_flag", "metric_remove",
  "credit_w", "credit_five", "credit_end",
  "save_w", "save_click", "acc_w", "spec_w", "exp_w",
  "sub_w", "sub_click", "next_start",
  "nt_teal", "nt_ai", "nt_professional", "nt_summary", "nt_for", "nt_job", "nt_seekers",
  "nt_six", "nt_steps", "end_last",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
