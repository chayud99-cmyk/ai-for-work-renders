export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type LF13Props = { tl: Timeline };

// Must equal the anchor names in build_timeline_lf13.py SPEC (build_timeline_lf13.py checks this on every run).
export const REQUIRED: string[] = [
  "add_click", "add_w", "admin_draft", "admin_exp", "admin_tgt",
  "aloud_w", "audit_w", "bring_w", "broad2_w", "broad_w",
  "centre_a", "centre_r", "ch1_end", "ch1_head", "ch1_start",
  "ch2_end", "ch2_start", "ch3_end", "ch3_start", "ch4_end",
  "ch4_start", "ch5_end", "ch5_start", "ch6_start", "clear_w",
  "compare_jd", "compare_w", "consist_w", "credits2_w", "credits_w",
  "delete_w", "draft2_w", "draft_w", "end_last", "ex1_gap",
  "ex1_quote", "ex1_w", "ex2_gap", "ex2_quote", "ex2_w",
  "generic_tgt", "generic_w", "guarantee_w", "hook_claim", "hook_end",
  "hook_start", "identify_w", "import_w", "invent_w", "jot_w",
  "lock_w", "metrics_w", "mock_w", "motivated_w", "next_start",
  "nt_3", "nt_bullets", "nt_cv", "nt_fix", "nt_improve",
  "nt_in", "nt_job", "nt_seekers", "nt_steps", "nt_teal",
  "nt_them", "opt_w", "percent_w", "plain_w", "profsec_w",
  "recap_w", "recheck_w", "records_w", "retail_draft", "retail_exp",
  "retail_tgt", "return_w", "revenue_w", "sched_w", "select_w",
  "sharpen_w", "signal_w", "sits_w", "skill_w", "start_w",
  "sub_click", "sub_w", "suggest_click", "suggest_w", "target_w",
  "teal_w", "tgt_title", "three_w", "title_w", "trace_w",
  "transformed_w", "use_click", "use_w", "validate_w", "vet_all",
  "vet_exp", "vet_w", "watch_w",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
