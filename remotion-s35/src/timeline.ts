export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type S35Props = { tl: Timeline };

// Must equal the anchor names in build_timeline.py SPEC (build_timeline.py checks this on every run).
export const REQUIRED: string[] = [
  "hook_start", "term1", "hook_five", "hook_end",
  "upload_w", "upload_click", "jd_w", "jd_click", "jd_done", "scan_w", "scan_click", "scan_end",
  "check_start", "add_start", "add_end",
  "master_w", "save_w", "save_end",
  "plan_start", "plan_five", "plan_end",
  "rescan_w", "rescan_click", "rescan_end",
  "recap_w", "recap_end",
  "sub_w", "sub_click", "next_start",
  "nt_jobscan", "nt_six", "nt_cv", "nt_keyword", "nt_match", "end_last", "nt_steps",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
