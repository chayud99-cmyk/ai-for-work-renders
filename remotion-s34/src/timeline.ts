export type TWord = { i: number; w: string; s: number; e: number };
export type Anch = Record<string, number>;
export type Timeline = { fps: number; duration_s: number; anchors: Anch; words: TWord[] };
export type S34Props = { tl: Timeline };

// Must equal the anchor names in build_timeline.py SPEC (build_timeline.py checks this on every run).
export const REQUIRED: string[] = [
  "hook_start", "row_tables", "row_header", "row_footer", "skills_hl", "hook_end",
  "upload_w", "upload_click", "jd_w", "jd_click", "jd_done", "scan_w", "scan_click", "scan_end",
  "check_start", "w_columns", "w_tables", "w_text", "w_headers", "w_footers", "w_graphics", "graphics_end",
  "rebuild_start", "rebuild_morph", "rescan_w", "rescan_click", "rescan_end",
  "ex_start", "m_upload", "m_inspect", "m_rebuild", "m_end",
  "plan_start", "plan_five", "plan_end", "clean_start", "parse_w", "not_promise",
  "sub_w", "sub_click", "next_start",
  "nt_jobscan", "nt_cv", "nt_keyword", "nt_match", "nt_six", "nt_steps", "end_last",
];

// Fail-fast: reading an anchor that is not in timeline.json throws instead of returning NaN.
export const guard = (a: Anch): Anch =>
  new Proxy(a, {
    get: (o, k) => {
      if (typeof k === "string" && !(k in o)) throw new Error(`timeline.json is missing anchor "${k}"`);
      return (o as Anch)[k as string];
    },
  });
