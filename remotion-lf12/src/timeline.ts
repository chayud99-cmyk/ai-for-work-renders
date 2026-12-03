export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type LF12Props = { tl: Timeline };

// Must equal the anchor names in build_timeline_lf12.py SPEC (build_timeline_lf12.py checks this on every run).
export const REQUIRED: string[] = [
  "hook_start", "term1", "hook_jobscan", "hook_end", "chase_w",
  "pairs_w", "frozen_w", "runs_w", "m42", "m_format",
  "m_hard", "m_soft", "viz_w", "viz_end", "ch1_start",
  "ch1_head", "vac_w", "stash_w", "stash_click", "cv_w",
  "twin_w", "persona_w", "strip_w", "stable_w", "baseline_w",
  "swapped_w", "ch1_end", "ch2_start", "scan_w", "upload_w",
  "upload_click", "jd_w", "jd_click", "jd_done", "run_w",
  "run_click", "scan_end", "base_w", "plan_w", "plan_five",
  "plan_end", "plug_w", "verbatim_w", "payoff_w", "inventory_w",
  "ch2_end", "ch3_start", "sort_w", "bucket1_w", "recon_w",
  "bucket2_w", "bucket3_w", "check_w", "trade_w", "check_end",
  "ch4_start", "rewrite_w", "profile_w", "skills_w", "exp_w",
  "cite_w", "precise_w", "borrow_w", "save_w", "save_click",
  "ch4_end", "ch5_start", "rescan_w", "rescan_click", "rescan_end",
  "side_w", "viz2_w", "small_w", "perhaps_w", "weigh_w",
  "lower_w", "restore_w", "ch5_end", "ch6_start", "ship_w",
  "defend_w", "open_w", "master_w", "ledger_w", "spend_w",
  "spend2_w", "demo_w", "log_w", "split_w", "account_w",
  "sub_w", "sub_click", "next_start", "nt_jobscan", "nt_ats",
  "nt_cv", "nt_format", "nt_3", "nt_fixes", "end_last",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
