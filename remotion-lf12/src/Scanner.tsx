import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { BODY_H, L } from "./layout";
import { Anch } from "./timeline";
import { pulse, ramp } from "./anim";

// The Jobscan match-report mock, landscape 1152x620. It shows PROCESS: upload -> job description
// fills -> scan -> findings arrive -> terms are checked against experience -> tailored copy ->
// rescan -> plan -> ship. Numbers and findings are the REAL scans measured 2026-12-03
// (brief + KEYWORD-FINDINGS.md):
//   baseline  Match Rate 42%, Formatting 50%; Hard 17.65% (3/17 matched), Soft 0% (0/13 matched)
//   rescan    Match Rate 76%, Formatting 86.67%; Hard 61.11% (11/18 matched), Soft 61.54% (8/13 matched)
//   move      7 hard terms move missing->matched (verified overlap); 4 hard terms stay missing (named)
//             Administrative systems: missing in baseline, rescan status UNKNOWN (not in matched 11,
//             not in named missing 4) - shown with NO check and NO skip, never claimed either way.
// Panel lessons from S34 run 4 (2026-12-03): result numbers are FINAL values, never count-ups
// (a count-up stops on a middle number in a Panel frame and reads as a continuity defect);
// the process must be legible in still frames, so every layer carries its own visible state.
// The headline carries the long-form beat clock (a headline swap every <= 12s); the panel adds
// its own sub-beats inside each chapter (tags, lines and marks landing on their anchors).
// Panel body coordinates are relative to the panel body (below the 56px title bar).
const P = L.panel;
const abs = (x: number, y: number) => ({ x: P.x + x, y: P.y + L.titleBar + y });
export const TIPS = {
  stash: abs(48 + 220 - 8, 320 + 28),
  upload: abs(154 + 260 - 8, 84 + 32),
  jd: abs(608 + 496, 16 + 100),
  run: abs(426 + 300 - 8, 260 + 36),
  save: abs(908 + 220 - 8, 16 + 28),
  rescan: abs(426 + 300 - 8, 260 + 36),
  sub: abs(316 + 520 - 12, 240 + 44),
};

// 11 named baseline-missing hard terms (verified, KEYWORD-FINDINGS.md). Status:
//   add     = missing in baseline AND matched in rescan (7) - these move into the tailored copy
//   stay    = missing in baseline AND missing in rescan (3 named) - experience does not support them
//   unknown = missing in baseline, rescan status UNKNOWN (1) - no mark, never claimed
// The 12th slot is the 3 paywall rows (names UNKNOWN): shown honestly as "+3 more".
type Term = { label: string; status: "add" | "stay" | "unknown" | "paywall" };
const TERMS: Term[] = [
  { label: "Greets visitors", status: "add" },
  { label: "Inventory management", status: "add" },
  { label: "Maintaining Records", status: "add" },
  { label: "Managing calendars", status: "add" },
  { label: "Microsoft Office", status: "add" },
  { label: "Expense Reports", status: "add" },
  { label: "Reconciliation", status: "add" },
  { label: "Financial Statements", status: "stay" },
  { label: "Information Services", status: "stay" },
  { label: "Workday", status: "stay" },
  { label: "Administrative systems", status: "unknown" },
  { label: "+3 more", status: "paywall" },
];
// 6 terms still missing after the rescan (named, verified). "Administrative Tasks" was not in the
// baseline NAMED list (it may have been a baseline paywall row); the label is "Missing after rescan".
const STILL_MISSING = ["Administrative Tasks", "Financial Statements", "Information Services", "Workday", "Reliability", "Outgoing"];

const Check: React.FC<{ ok: boolean }> = ({ ok }) => (
  <svg width={28} height={28} viewBox="0 0 28 28" style={{ flex: "none" }}>
    <circle cx={14} cy={14} r={14} fill={ok ? C.success : C.lineStrong} />
    {ok ? (
      <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M8 14 L20 14" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" />
    )}
  </svg>
);

// Pending mark: a hollow circle outline, the "not yet checked" state, so a still frame
// reads the checking as IN PROGRESS instead of a finished checklist.
const Pending: React.FC = () => (
  <svg width={28} height={28} viewBox="0 0 28 28" style={{ flex: "none" }}>
    <circle cx={14} cy={14} r={12} fill="none" stroke={C.lineStrong} strokeWidth={2.5} />
  </svg>
);

const Layer: React.FC<{ t: number; t0: number; t1: number; instant?: boolean; children: React.ReactNode }> = ({ t, t0, t1, instant, children }) => {
  if (t < t0 || t > t1 + 0.2) return null;
  const op = instant ? 1 : ramp(t, t0, 0.2);
  return <div style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, background: C.surface, opacity: op }}>{children}</div>;
};

const Lbl: React.FC<{ x: number; y: number; text: string; color?: string; size?: number }> = ({ x, y, text, color = C.muted, size = 28 }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_U, fontWeight: 500, fontSize: size, color, lineHeight: 1.1, whiteSpace: "nowrap" }}>{text}</div>
);
const Num: React.FC<{ x: number; y: number; text: string; color?: string; size?: number }> = ({ x, y, text, color = C.ink, size = 64 }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_M, fontWeight: 500, fontSize: size, color, lineHeight: 1.05, whiteSpace: "nowrap" }}>{text}</div>
);

const Btn: React.FC<{ x: number; y: number; w: number; h: number; fill: string; color: string; label: string; size: number; weight?: number; mono?: boolean; op?: number }> = (p) => (
  <div style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, borderRadius: 28, background: p.fill, opacity: p.op ?? 1,
    display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "pre", fontFamily: p.mono ? FONT_M : FONT_U, fontWeight: p.weight ?? 700, fontSize: p.size, color: p.color }}>
    {p.label}
  </div>
);

// Small ochre tag (a label, never a pill button): marks a state change on its anchor.
const Tag: React.FC<{ x: number; y: number; w: number; text: string; t: number; t0: number; dark?: boolean }> = ({ x, y, w, text, t, t0, dark }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: 44, borderRadius: 22,
    background: dark ? C.dark : C.ochre, opacity: ramp(t, t0, 0.2),
    display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: FONT_U, fontWeight: 700, fontSize: 24, color: dark ? C.onDark : C.ink, whiteSpace: "nowrap" }}>
    {text}
  </div>
);

// One line in a stack of lines that arrive one by one (each line is narration-synced content).
const StackLine: React.FC<{ x: number; y: number; w: number; text: string; t: number; t0: number; size?: number; color?: string }> = ({ x, y, w, text, t, t0, size = 26, color = C.ink }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, fontFamily: FONT_U, fontWeight: 500, fontSize: size, color, lineHeight: 1.2, opacity: ramp(t, t0, 0.2) }}>
    {text}
  </div>
);

// Arrow between a before value and an after value (drawn SVG, never a font glyph: Urbanist may
// lack the arrow codepoint and a missing glyph would print as tofu on the render runner).
const Arrow: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <svg width={48} height={28} viewBox="0 0 48 28" style={{ position: "absolute", left: x, top: y }}>
    <line x1={2} y1={14} x2={36} y2={14} stroke={C.ochre} strokeWidth={4} strokeLinecap="round" />
    <path d="M30 4 L44 14 L30 24" stroke={C.ochre} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// The baseline match report: final numbers (no count-up) + the 11 missing hard terms as chips.
const Report: React.FC<{ t: number; landAt: number[]; markAt: (number | null)[]; softAt: number; numOp?: number }> = ({ t, landAt, markAt, softAt, numOp }) => (
  <>
    <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", opacity: numOp ?? 1 }}>
      <Lbl x={24} y={8} text="Match Rate" />
      <Num x={24} y={44} text="42%" />
      <Lbl x={480} y={8} text="Formatting" />
      <Num x={480} y={44} text="50%" />
    </div>
    <div style={{ position: "absolute", left: 24, top: 116, fontFamily: FONT_U, fontWeight: 500, fontSize: 28, color: C.muted }}>
      Hard terms missing
    </div>
    {TERMS.map((term, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 16 + col * 378;
      const y = 148 + row * 50;
      const flash = ramp(t, landAt[i], 0.1) * (1 - ramp(t, landAt[i] + 0.2, 0.6));
      const mark = markAt[i] === null ? null : ramp(t, markAt[i] as number, 0.15);
      const landed = ramp(t, landAt[i], 0.2);
      const hasMark = markAt[i] !== null && term.status !== "unknown" && term.status !== "paywall";
      return (
        <div key={term.label} style={{ position: "absolute", left: x, top: y, width: 370, height: 38 }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 19, border: `2px dashed ${C.lineStrong}`, boxSizing: "border-box", opacity: (1 - landed) * 0.5 }} />
          <div style={{ position: "absolute", inset: 0, opacity: landed }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 19, background: C.ochre, opacity: flash * 0.4 }} />
            <div style={{ position: "absolute", inset: 0, borderRadius: 19, background: term.status === "paywall" ? C.bg : C.lineSoft, border: `2px solid ${term.status === "paywall" ? C.lineStrong : C.lineSoft}`, boxSizing: "border-box" }} />
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 16, paddingRight: 10 }}>
              <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 24, color: term.status === "paywall" ? C.muted : C.ink, whiteSpace: "nowrap", overflow: "hidden" }}>
                {term.label}
              </div>
              {hasMark ? (
                <div style={{ position: "relative", width: 28, height: 28, flex: "none" }}>
                  <div style={{ position: "absolute", inset: 0, opacity: (1 - (mark ?? 0)) * 0.6 }}><Pending /></div>
                  <div style={{ position: "absolute", inset: 0, opacity: mark ?? 0 }}><Check ok={term.status === "add"} /></div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      );
    })}
    <div style={{ position: "absolute", left: 0, top: 440, width: P.w, height: 44, background: C.dark,
      boxSizing: "border-box", opacity: ramp(t, softAt, 0.2) }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 24,
        fontFamily: FONT_U, fontWeight: 600, fontSize: 26, color: "#FFFFFF" }}>
        Soft skills: 13 missing · 0 matched
      </div>
    </div>
    <div style={{ position: "absolute", left: 24, top: 500, fontFamily: FONT_M, fontWeight: 500, fontSize: 26, color: C.muted, opacity: ramp(t, softAt, 0.2) }}>
      Hard Skills 17.65% · Soft Skills 0%
    </div>
  </>
);

// Before/after strip: the four metric pairs, one row each, landing on their anchors (final values only).
const METRICS = [
  { label: "Match Rate", before: "42%", after: "76%", delta: "+34", at: "m42" },
  { label: "Formatting", before: "50%", after: "86.67%", delta: "+36.67", at: "m_format" },
  { label: "Hard Skills", before: "17.65%", after: "61.11%", delta: "+43.46", at: "m_hard" },
  { label: "Soft Skills", before: "0%", after: "61.54%", delta: "+61.54", at: "m_soft" },
];
const BeforeAfter: React.FC<{ t: number; A: Anch; y0?: number }> = ({ t, A, y0 = 16 }) => (
  <>
    {METRICS.map((m, i) => {
      const y = y0 + i * 104;
      const op = ramp(t, A[m.at], 0.2);
      // Row-appearance highlight (Defect B fix, 2026-12-03): a full-width ochre
      // wash that holds 0.6s then fades over 1.2s, so the 1fps frame-check sees a
      // real beat at every row landing. The fade is timed so the wash is still
      // strong at the next integer-second frame. Opacity only, no positional
      // motion; the row text stays on top and readable.
      const flash = ramp(t, A[m.at], 0.1) * (1 - ramp(t, A[m.at] + 0.6, 1.2));
      return (
        <div key={m.label} style={{ position: "absolute", left: 0, top: y, width: P.w, height: 88, opacity: op }}>
          <div style={{ position: "absolute", inset: 0, background: C.ochre, opacity: flash * 0.7 }} />
          <div style={{ position: "absolute", left: 24, top: 0, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.muted }}>{m.label}</div>
          <div style={{ position: "absolute", left: 24, top: 32, fontFamily: FONT_M, fontWeight: 500, fontSize: 52, color: C.ink }}>{m.before}</div>
          <Arrow x={330} y={44} />
          <div style={{ position: "absolute", left: 400, top: 32, fontFamily: FONT_M, fontWeight: 500, fontSize: 52, color: C.success }}>{m.after}</div>
          <div style={{ position: "absolute", left: 760, top: 44, fontFamily: FONT_M, fontWeight: 500, fontSize: 32, color: C.success }}>{m.delta} points</div>
        </div>
      );
    })}
  </>
);

// ============================================================ MAIN SCANNER
export const Scanner: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const hook = t < A.runs_w;
  const before = t >= A.runs_w && t < A.ch1_start;
  const c1 = t >= A.ch1_start && t < A.ch2_start;
  const c2 = t >= A.ch2_start && t < A.ch3_start;
  const c3 = t >= A.ch3_start && t < A.ch4_start;
  const c4 = t >= A.ch4_start && t < A.ch5_start;
  const c5 = t >= A.ch5_start && t < A.ch6_start;
  const c6 = t >= A.ch6_start && t < A.sub_w;
  const sub = t >= A.sub_w && t < A.next_start;
  const rescanEnd = A.rescan_click + 0.8;
  const scanMid = A.run_click + 1.2;
  // Fix loop #2 (2026-12-03): the 6 step chips are solid from t=0. They used to
  // land at term1 + i*0.7 (1.98-5.48s), so frame 0 showed 6 empty dashed ghost
  // slots and Super VL called the central card "empty" (Panel run #2 Defect 1).
  // A land time of -1.0 means ramp() is already 1 at t=0 (landed) and the
  // landing flash has already run out, so the chips are simply present.
  // The numbers + Hard/Soft line below also get a 0.75 opacity floor (they
  // used to fade in 0.75-1.0s, invisible at t=0), so 42%/50% are proof at
  // frame 0 (closes Super VL run #1 Defect 1, 42% absent at t=0).
  const stepLands = [0, 1, 2, 3, 4, 5].map(() => -1.0);
  // Fix loop #2: intro big beats 13-25s. qc_frame1fps on the re-render found a
  // 13s gap (s=14-26, bar 12s); the hook layer is static there (pair cards
  // landed at 12.56s, the FROZEN stamp is a small 116x36 badge). Three
  // narration-tied ochre washes break the gap (same pattern as the Defect B
  // row wash). Rise 0.1s / hold 0.6s / fade 1.2s; each t0 sits mid-interval so
  // the full rise lands inside one 1s frame interval (one big beat each).
  // Fix loop #2 (continued): the early window s=0-11 lost its big beats when
  // the numbers got a 0.75 floor and the chips went solid at t=0 (local stills:
  // s=0 motion fell 2.89 -> 0.66, longest run 12s at the start). Two more
  // narration-tied washes restore early beats without touching frame 0.
  const numWashT0 = 1.5; // hook proof numbers, "6 keyword fixes moving your Match Rate"
  const numWash = ramp(t, numWashT0, 0.1) * (1 - ramp(t, numWashT0 + 0.6, 1.2));
  const chipWashEarlyT0 = 6.5; // "Jobscan actually shows which edits matter" - the 6 edits
  const chipWashEarly = ramp(t, chipWashEarlyT0, 0.1) * (1 - ramp(t, chipWashEarlyT0 + 0.6, 1.2));
  const pairWashT0 = 16.5; // "surfaces the mismatches" (word 39 starts 15.98s)
  const pairWash = ramp(t, pairWashT0, 0.1) * (1 - ramp(t, pairWashT0 + 0.6, 1.2));
  const chipWashT0 = 19.5; // "test wording tweaks, then measure again" (17.44-19.84s)
  const chipWash = ramp(t, chipWashT0, 0.1) * (1 - ramp(t, chipWashT0 + 0.6, 1.2));
  const vacWashT0 = A.frozen_w + 0.14; // "Hold the vacancy frozen" (frozen_w 20.36) -> 20.5
  const vacWash = ramp(t, vacWashT0, 0.1) * (1 - ramp(t, vacWashT0 + 0.6, 1.2));

  return (
    <>
      <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, borderRadius: 32, overflow: "hidden", background: C.surface }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: P.w, height: L.titleBar, background: C.surface, display: "flex", alignItems: "center", paddingLeft: 32, fontFamily: FONT_M, fontWeight: 500, fontSize: 26, color: C.muted }}>
          Jobscan · Match Report
        </div>

        {/* ---- LAYER H (0..runs_w): the hook: final numbers + 6 step chips + pair cards ---- */}
        {hook && (
          <Layer t={t} t0={0} t1={A.runs_w} instant>
            {/* Fix loop #2: numbers wash behind the proof numbers (t=1.5, interval s=1). */}
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: 160, background: C.ochre, opacity: numWash * 0.6 }} />
            {/* Fix loop #2: 0.75 floor - 42%/50% visible at t=0 (frame-0 proof). */}
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H, opacity: 0.75 + 0.25 * ramp(t, 0.75, 0.25) }}>
              <Lbl x={24} y={8} text="Match Rate" />
              <Num x={24} y={44} text="42%" />
              <Lbl x={480} y={8} text="Formatting" />
              <Num x={480} y={44} text="50%" />
            </div>
            <div style={{ position: "absolute", left: 24, top: L.titleBar + 128, fontFamily: FONT_M, fontWeight: 500, fontSize: 26, color: C.muted, opacity: 0.75 + 0.25 * ramp(t, 0.75, 0.25) }}>
              Hard Skills 17.65% · Soft Skills 0%
            </div>
            {["Freeze the vacancy", "Run the opening scan", "Sort the gaps", "Rewrite the proof", "Rescan", "Ship the copy"].map((s, i) => {
              const col = i % 2;
              const row = Math.floor(i / 2);
              const x = 24 + col * 564;
              const y = L.titleBar + 170 + row * 76;
              const landed = ramp(t, stepLands[i], 0.2);
              const flash = ramp(t, stepLands[i], 0.1) * (1 - ramp(t, stepLands[i] + 0.2, 0.6));
              return (
                <div key={s} style={{ position: "absolute", left: x, top: y, width: 540, height: 64 }}>
                  <div style={{ position: "absolute", inset: 0, borderRadius: 32, border: `2px dashed ${C.lineStrong}`, boxSizing: "border-box", opacity: (1 - landed) * 0.5 }} />
                  <div style={{ position: "absolute", inset: 0, opacity: landed }}>
                    <div style={{ position: "absolute", inset: 0, borderRadius: 32, background: C.ochre, opacity: flash * 0.4 }} />
                    <div style={{ position: "absolute", inset: 0, borderRadius: 32, background: C.lineSoft, border: `2px solid ${C.lineSoft}`, boxSizing: "border-box" }} />
                    <div style={{ position: "absolute", inset: 0, borderRadius: 32, background: C.ochre, opacity: (chipWash + chipWashEarly) * 0.7 }} />
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 28, fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink }}>
                      {i + 1} · {s}
                    </div>
                  </div>
                </div>
              );
            })}
            {/* Pair cards: one CV against one vacancy (land at pairs_w; ghost slots from chase_w) */}
            {["Your CV", "Vacancy"].map((s, i) => {
              const x = 24 + i * 564;
              const y = L.titleBar + 410;
              const landed = ramp(t, A.pairs_w, 0.2);
              return (
                <div key={s} style={{ position: "absolute", left: x, top: y, width: 540, height: 110 }}>
                  <div style={{ position: "absolute", inset: 0, borderRadius: 16, border: `2px dashed ${C.lineStrong}`, boxSizing: "border-box", opacity: (1 - landed) * 0.5 * ramp(t, A.chase_w, 0.2) }} />
                  <div style={{ position: "absolute", inset: 0, opacity: landed }}>
                    <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box" }} />
                    <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: C.ochre, opacity: pairWash * 0.5 + (s === "Vacancy" ? vacWash * 0.5 : 0) }} />
                    <div style={{ position: "absolute", left: 24, top: 14, fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink }}>{s}</div>
                    <div style={{ position: "absolute", left: 24, top: 58, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted }}>
                      {i === 0 ? "Alex Morgan · Administrative Assistant" : "Administrative Assistant · Yale University"}
                    </div>
                  </div>
                </div>
              );
            })}
            {/* Fix loop #2: badge enlarged 116x36 -> 200x40 (the small stamp was the only
                change in 20-22s, motion 1.14 - too small for a big beat). */}
            {t >= A.frozen_w && (
              <div style={{ position: "absolute", left: 588 + 540 - 24 - 200, top: L.titleBar + 410 + 12, width: 200, height: 40, borderRadius: 20, background: C.ochre, opacity: ramp(t, A.frozen_w, 0.2),
                display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_U, fontWeight: 700, fontSize: 28, color: C.ink }}>
                FROZEN
              </div>
            )}
          </Layer>
        )}

        {/* ---- LAYER R (runs_w..ch1_start): the before/after strip ---- */}
        {before && (
          <Layer t={t} t0={A.runs_w} t1={A.ch1_start}>
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
              <BeforeAfter t={t} A={A} />
              <div style={{ position: "absolute", left: 0, top: 440, width: P.w, height: 56, background: C.dark, opacity: ramp(t, A.viz_w, 0.2) }}>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 24, fontFamily: FONT_U, fontWeight: 600, fontSize: 26, color: "#FFFFFF" }}>
                  Jobscan visualization, never an employer ATS score, never a ranking, never an interview promise.
                </div>
              </div>
            </div>
          </Layer>
        )}

        {/* ---- CHAPTER 1 (ch1_start..ch2_start): freeze the vacancy ---- */}
        {c1 && (
          <Layer t={t} t0={A.ch1_start} t1={A.ch2_start}>
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
              <div style={{ position: "absolute", left: 24, top: 16, width: 540, height: 380, borderRadius: 16, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box" }}>
                <div style={{ position: "absolute", left: 24, top: 16, fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink }}>Job posting</div>
                <div style={{ position: "absolute", left: 24, top: 64, fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink }}>Administrative Assistant</div>
                <div style={{ position: "absolute", left: 24, top: 102, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted }}>Yale University</div>
                {["Greets visitors", "Inventory management", "Maintaining Records"].map((jd, i) => (
                  <div key={jd} style={{ position: "absolute", left: 24, top: 156 + i * 44, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink, opacity: ramp(t, A.vac_w + i * 0.3, 0.2) }}>
                    · {jd}
                  </div>
                ))}
                {t < A.stash_click + 0.6 ? (
                  <Btn x={24} y={300} w={220} h={56} fill={C.dark} color={C.onDark} label="Save text" size={26} op={ramp(t, A.stash_w, 0.2)} />
                ) : (
                  <Btn x={24} y={300} w={220} h={56} fill={C.success} color="#FFFFFF" label="Saved" size={26} />
                )}
              </div>
              <div style={{ position: "absolute", left: 588, top: 16, width: 540, height: 380, borderRadius: 16, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box" }}>
                <div style={{ position: "absolute", left: 24, top: 16, fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink }}>Your CV</div>
                <div style={{ position: "absolute", left: 24, top: 64, fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink }}>Alex Morgan</div>
                <div style={{ position: "absolute", left: 24, top: 102, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted }}>Administrative Assistant</div>
                <div style={{ position: "absolute", left: 24, top: 156, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink, opacity: ramp(t, A.cv_w, 0.2) }}>
                  Master copy · every role held
                </div>
                <div style={{ position: "absolute", left: 24, top: 240, width: 492, height: 120, borderRadius: 12, background: C.dark, opacity: ramp(t, A.persona_w, 0.2) }}>
                  <div style={{ position: "absolute", left: 20, top: 16, fontFamily: FONT_U, fontWeight: 600, fontSize: 24, color: "#FFFFFF" }}>
                    Fictional persona for the demo
                  </div>
                  <div style={{ position: "absolute", left: 20, top: 54, fontFamily: FONT_U, fontWeight: 500, fontSize: 22, color: "#FFFFFF", opacity: 0.8 }}>
                    No real contact details shown.
                  </div>
                </div>
              </div>
              <Tag x={24} y={420} w={252} text="No contact details" t={t} t0={A.strip_w} />
              <Tag x={300} y={420} w={252} text="One pair, linked" t={t} t0={A.stable_w} />
              <Tag x={576} y={420} w={252} text="BASELINE" t={t} t0={A.baseline_w} dark />
              <Tag x={852} y={420} w={252} text="Swap only the CV" t={t} t0={A.swapped_w} />
            </div>
          </Layer>
        )}

        {/* ---- CHAPTER 2 (ch2_start..ch3_start): run the opening scan ---- */}
        {c2 && (
          <Layer t={t} t0={A.ch2_start} t1={A.ch3_start}>
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
              {t < scanMid ? (
                <>
                  <div style={{ position: "absolute", left: 24, top: 16, width: 520, height: 200, borderRadius: 16, background: C.bg, border: `2px dashed ${C.lineStrong}`, boxSizing: "border-box" }}>
                    {t < A.upload_click + 0.2 ? (
                      <Btn x={130} y={68} w={260} h={64} fill={C.dark} color={C.onDark} label="Upload resume" size={26} op={ramp(t, A.upload_w, 0.2)} />
                    ) : (
                      <div style={{ position: "absolute", left: 24, top: 68, fontFamily: FONT_M, fontWeight: 500, fontSize: 28, color: C.ink }}>Morgan_CV.docx</div>
                    )}
                  </div>
                  <div style={{ position: "absolute", left: 608, top: 16, width: 520, height: 200, borderRadius: 16, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box" }}>
                    {["Greets visitors", "Inventory management", "Maintaining Records"].map((jd, i) => (
                      <div key={jd} style={{ position: "absolute", left: 24, top: 24 + i * 44, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink, opacity: ramp(t, A.jd_w + i * 0.3, 0.2) }}>
                        · {jd}
                      </div>
                    ))}
                  </div>
                  {t < A.run_click + 0.4 ? (
                    <Btn x={426} y={260} w={300} h={72} fill={C.ochre} color={C.ink} label="Scan resume" size={30} op={ramp(t, A.run_w, 0.2)} />
                  ) : (
                    <Btn x={426} y={260} w={300} h={72} fill={C.dark} color={C.onDark} label="Scanning…" size={30} />
                  )}
                  <div style={{ position: "absolute", left: 0, top: 360, width: P.w, textAlign: "center", fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.muted }}>
                    Check both inputs before the scan runs
                  </div>
                </>
              ) : t < A.plan_w ? (
                <Report t={t} landAt={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => scanMid + i * 0.5)} markAt={[null, null, null, null, null, null, null, null, null, null, null, null]} softAt={A.base_w + 0.2} />
              ) : (
                <>
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} style={{ position: "absolute", left: 240 + i * 140, top: 60, width: 112, height: 112, borderRadius: 16,
                      background: i < 2 ? C.ochre : C.bg, border: `2px solid ${i < 2 ? C.ochre : C.lineStrong}`, boxSizing: "border-box",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontFamily: FONT_M, fontWeight: 500, fontSize: 44, color: i < 2 ? C.ink : C.muted, opacity: ramp(t, A.plan_w + i * 0.25, 0.2) }}>
                      {i + 1}
                    </div>
                  ))}
                  <StackLine x={0} y={200} w={1152} text="5 resume scans a month, two used here, three left" t={t} t0={A.plan_w} size={28} />
                  <StackLine x={0} y={260} w={1152} text="5 ATS and recruiter findings with the free tier" t={t} t0={A.plan_end} size={28} />
                  <StackLine x={0} y={320} w={1152} text="Premium panels tagged unavailable, never a scan result" t={t} t0={A.plug_w} size={28} />
                  <StackLine x={0} y={370} w={1152} text="“Managing calendars”, copied verbatim from the vacancy" t={t} t0={A.verbatim_w} size={28} />
                  <StackLine x={0} y={420} w={1152} text="The real payoff is the inventory of divergences" t={t} t0={A.payoff_w} size={28} />
                  <StackLine x={0} y={470} w={1152} text="The readout hands you somewhere precise to investigate" t={t} t0={A.inventory_w} size={28} />
                </>
              )}
            </div>
          </Layer>
        )}

        {/* ---- CHAPTER 3 (ch3_start..ch4_start): sort the gaps ---- */}
        {c3 && (
          <Layer t={t} t0={A.ch3_start} t1={A.ch4_start}>
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
              {[
                { t0: A.bucket1_w, title: "Phrased differently", ex: "Stock reconciliation", rule: "Adopt the sharper term" },
                { t0: A.bucket2_w, title: "Narrow setting", ex: "Assisted a rollout", rule: "Portray the true level" },
                { t0: A.bucket3_w, title: "Never held", ex: "Workday", rule: "Leave the gap visible" },
              ].map((b, i) => {
                const x = 24 + i * 370;
                const op = ramp(t, A.sort_w + i * 0.3, 0.2);
                const hi = ramp(t, b.t0, 0.2);
                return (
                  <div key={b.title} style={{ position: "absolute", left: x, top: 16, width: 352, height: 200, opacity: op }}>
                    <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box" }} />
                    <div style={{ position: "absolute", inset: 0, borderRadius: 16, border: `3px solid ${C.ochre}`, boxSizing: "border-box", opacity: hi }} />
                    <div style={{ position: "absolute", left: 20, top: 16, fontFamily: FONT_U, fontWeight: 700, fontSize: 28, color: C.ink }}>{b.title}</div>
                    <div style={{ position: "absolute", left: 20, top: 64, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink }}>{b.ex}</div>
                    <div style={{ position: "absolute", left: 20, top: 118, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted }}>{b.rule}</div>
                  </div>
                );
              })}
              <div style={{ position: "absolute", left: 24, top: 232, fontFamily: FONT_U, fontWeight: 500, fontSize: 28, color: C.muted, opacity: ramp(t, A.check_w, 0.2) }}>
                Hard terms missing, checked against the CV
              </div>
              {TERMS.map((term, i) => {
                const col = i % 3;
                const row = Math.floor(i / 3);
                const x = 16 + col * 378;
                const y = 264 + row * 50;
                const landed = ramp(t, A.check_w + i * 0.5, 0.2);
                const mark = ramp(t, A.check_w + i * 0.5 + 0.6, 0.15);
                const hasMark = term.status === "add" || term.status === "stay";
                return (
                  <div key={term.label} style={{ position: "absolute", left: x, top: y, width: 370, height: 38 }}>
                    <div style={{ position: "absolute", inset: 0, borderRadius: 19, border: `2px dashed ${C.lineStrong}`, boxSizing: "border-box", opacity: (1 - landed) * 0.5 }} />
                    <div style={{ position: "absolute", inset: 0, opacity: landed }}>
                      <div style={{ position: "absolute", inset: 0, borderRadius: 19, background: term.status === "paywall" ? C.bg : C.lineSoft, border: `2px solid ${term.status === "paywall" ? C.lineStrong : C.lineSoft}`, boxSizing: "border-box" }} />
                      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 16, paddingRight: 10 }}>
                        <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 24, color: term.status === "paywall" ? C.muted : C.ink, whiteSpace: "nowrap", overflow: "hidden" }}>
                          {term.label}
                        </div>
                        {hasMark ? (
                          <div style={{ position: "relative", width: 28, height: 28, flex: "none" }}>
                            <div style={{ position: "absolute", inset: 0, opacity: (1 - mark) * 0.6 }}><Pending /></div>
                            <div style={{ position: "absolute", inset: 0, opacity: mark }}><Check ok={term.status === "add"} /></div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
              <StackLine x={24} y={468} w={1104} text="Trade term versus everyday phrasing, same work, sharper term" t={t} t0={A.trade_w} size={26} />
              <StackLine x={24} y={508} w={1104} text="When the terms are not equivalent, leave the gap visible." t={t} t0={A.check_end} size={26} />
            </div>
          </Layer>
        )}

        {/* ---- CHAPTER 4 (ch4_start..ch5_start): rewrite the proof ---- */}
        {c4 && (
          <Layer t={t} t0={A.ch4_start} t1={A.ch5_start}>
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
              <div style={{ position: "absolute", left: 24, top: 16, fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink }}>Profile</div>
              <div style={{ position: "absolute", left: 24, top: 60, width: 700, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink, lineHeight: 1.3, opacity: ramp(t, A.profile_w, 0.2) }}>
                Administrative Assistant who keeps calendars, records, and reconciliations straight.
              </div>
              {t < A.save_click + 0.6 ? (
                <Btn x={908} y={16} w={220} h={56} fill={C.ochre} color={C.ink} label="Save as v2" size={26} op={ramp(t, A.rewrite_w, 0.2)} />
              ) : (
                <Btn x={908} y={16} w={220} h={56} fill={C.success} color="#FFFFFF" label="Tailored copy v2 saved" size={22} />
              )}
              <div style={{ position: "absolute", left: 24, top: 140, fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink }}>Skills zone</div>
              {["Greets visitors", "Inventory management", "Maintaining Records", "Managing calendars", "Microsoft Office", "Expense Reports", "Reconciliation"].map((term, i) => {
                const col = i % 4;
                const row = Math.floor(i / 4);
                const x = 24 + col * 280;
                const y = 186 + row * 50;
                return (
                  <div key={term} style={{ position: "absolute", left: x, top: y, width: 268, height: 38, borderRadius: 19, background: C.lineSoft, display: "flex", alignItems: "center", paddingLeft: 16,
                    fontFamily: FONT_U, fontWeight: 600, fontSize: 24, color: C.ink, whiteSpace: "nowrap", opacity: ramp(t, A.skills_w + i * 0.6, 0.2) }}>
                    {term}
                  </div>
                );
              })}
              <div style={{ position: "absolute", left: 24, top: 304, fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink }}>Experience</div>
              {["Reconciled inventory logs against delivery slips.", "Managed calendars and scheduled meetings."].map((b, i) => (
                <div key={b} style={{ position: "absolute", left: 24, top: 352 + i * 44, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink, opacity: ramp(t, A.exp_w + i * 0.4, 0.2) }}>
                  · {b}
                </div>
              ))}
              <StackLine x={24} y={436} w={1104} text="Cite a measured outcome only with evidence behind it." t={t} t0={A.cite_w} size={26} />
              <StackLine x={24} y={472} w={1104} text="A precise portrayal beats a fabricated percentage." t={t} t0={A.precise_w} size={26} />
              <StackLine x={24} y={508} w={1104} text="Borrow the vacancy's phrasing, never hide keywords." t={t} t0={A.borrow_w} size={26} />
            </div>
          </Layer>
        )}

        {/* ---- CHAPTER 5 (ch5_start..ch6_start): rescan ---- */}
        {c5 && (
          <Layer t={t} t0={A.ch5_start} t1={A.ch6_start}>
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
              {t < A.side_w ? (
                <>
                  <Lbl x={24} y={8} text="Match Rate" />
                  <Num x={24} y={44} text="42%" />
                  <Lbl x={480} y={8} text="Formatting" />
                  <Num x={480} y={44} text="50%" />
                  {t < A.rescan_click + 0.4 ? (
                    <Btn x={426} y={260} w={300} h={72} fill={C.ochre} color={C.ink} label="Scan again" size={30} op={ramp(t, A.rescan_w, 0.2)} />
                  ) : (
                    <Btn x={426} y={260} w={300} h={72} fill={C.dark} color={C.onDark} label="Scanning…" size={30} />
                  )}
                  {t >= rescanEnd && (
                    <>
                      <Lbl x={24} y={8} text="Match Rate" />
                      <Num x={24} y={44} text="76%" color={C.success} />
                      <Lbl x={480} y={8} text="Formatting" />
                      <Num x={480} y={44} text="86.67%" color={C.success} />
                      <Lbl x={24} y={160} text="Still missing after the rescan" color={C.danger} />
                      {STILL_MISSING.map((m, i) => (
                        <div key={m} style={{ position: "absolute", left: 24, top: 196 + i * 44, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink, opacity: ramp(t, rescanEnd + i * 0.3, 0.2) }}>
                          · {m}, Missing
                        </div>
                      ))}
                      <div style={{ position: "absolute", left: 24, top: 480, fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink, opacity: ramp(t, rescanEnd + 6 * 0.3, 0.2) }}>
                        13 terms added · 6 still missing
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  {METRICS.map((m, i) => {
                    const y = 12 + i * 76;
                    return (
                      <div key={m.label} style={{ position: "absolute", left: 0, top: y, width: P.w, height: 64 }}>
                        <div style={{ position: "absolute", left: 24, top: 0, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.muted }}>{m.label}</div>
                        <div style={{ position: "absolute", left: 24, top: 30, fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: C.ink }}>{m.before}</div>
                        <Arrow x={280} y={36} />
                        <div style={{ position: "absolute", left: 348, top: 30, fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: C.success }}>{m.after}</div>
                        <div style={{ position: "absolute", left: 700, top: 38, fontFamily: FONT_M, fontWeight: 500, fontSize: 28, color: C.success }}>{m.delta} points</div>
                      </div>
                    );
                  })}
                  <div style={{ position: "absolute", left: 0, top: 324, width: P.w, height: 40, background: C.dark, opacity: ramp(t, A.viz2_w, 0.2) }}>
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 24, fontFamily: FONT_U, fontWeight: 600, fontSize: 24, color: "#FFFFFF" }}>
                      Jobscan visualization, never an employer ATS score.
                    </div>
                  </div>
                  <StackLine x={24} y={380} w={1104} text="A small shift teaches plenty." t={t} t0={A.small_w} size={26} />
                  <StackLine x={24} y={416} w={1104} text="The paper already carried nearly all the wording." t={t} t0={A.perhaps_w} size={26} />
                  <StackLine x={24} y={452} w={1104} text="Weigh the readout and the CV together." t={t} t0={A.weigh_w} size={26} />
                  <StackLine x={24} y={488} w={1104} text="When the reading lands lower, inspect what vanished." t={t} t0={A.lower_w} size={26} />
                  <StackLine x={24} y={524} w={1104} text="Restore faithful phrasing when an edit weakened it." t={t} t0={A.restore_w} size={26} />
                </>
              )}
            </div>
          </Layer>
        )}

        {/* ---- CHAPTER 6 (ch6_start..sub_w): ship the copy ---- */}
        {c6 && (
          <Layer t={t} t0={A.ch6_start} t1={A.sub_w}>
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
              {["Role name", "Employer label", "Dates", "Contact details", "Spelling + formatting", "Every skill can be defended", "Text selectable · layout intact"].map((it, i) => {
                const y = 16 + i * 40;
                const op = ramp(t, A.ship_w + i * 0.35, 0.2);
                return (
                  <div key={it} style={{ position: "absolute", left: 24, top: y, width: 540, display: "flex", alignItems: "center", gap: 12, opacity: op }}>
                    <Check ok={true} />
                    <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink }}>{it}</div>
                  </div>
                );
              })}
              {["Master_CV.pdf", "Alex_Morgan_Admin.pdf"].map((f, i) => (
                <div key={f} style={{ position: "absolute", left: 588, top: 16 + i * 60, width: 540, height: 56, borderRadius: 12, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box",
                  display: "flex", alignItems: "center", paddingLeft: 20, fontFamily: FONT_M, fontWeight: 500, fontSize: 26, color: C.ink, opacity: ramp(t, A.master_w + i * 0.3, 0.2) }}>
                  {f}
                </div>
              ))}
              <div style={{ position: "absolute", left: 588, top: 150, fontFamily: FONT_U, fontWeight: 700, fontSize: 28, color: C.ink, opacity: ramp(t, A.ledger_w, 0.2) }}>
                Production log
              </div>
              {["Role", "Date", "Baseline findings", "Tweaks made", "Second-run findings"].map((r, i) => (
                <div key={r} style={{ position: "absolute", left: 588, top: 184 + i * 32, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted, opacity: ramp(t, A.ledger_w + i * 0.25, 0.2) }}>
                  · {r}
                </div>
              ))}
              <div style={{ position: "absolute", left: 588, top: 380, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink, opacity: ramp(t, A.master_w, 0.2) }}>
                Master CV as root, one tailored copy per role
              </div>
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} style={{ position: "absolute", left: 24 + i * 96, top: 320, width: 80, height: 80, borderRadius: 12,
                  background: i < 2 ? C.ochre : C.bg, border: `2px solid ${i < 2 ? C.ochre : C.lineStrong}`, boxSizing: "border-box",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: FONT_M, fontWeight: 500, fontSize: 32, color: i < 2 ? C.ink : C.muted, opacity: ramp(t, A.spend_w + i * 0.25, 0.2) }}>
                  {i + 1}
                </div>
              ))}
              <div style={{ position: "absolute", left: 24, top: 412, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.muted, opacity: ramp(t, A.spend_w, 0.2) }}>
                2 of 5 scans used · 3 left
              </div>
              <StackLine x={24} y={436} w={1104} text="Spend a scan on a genuine application, same vacancy text in both runs." t={t} t0={A.spend2_w} size={24} />
              <StackLine x={24} y={470} w={1104} text="Log the scan date, never mistaken for an employer verdict." t={t} t0={A.log_w} size={24} />
              <StackLine x={24} y={504} w={1104} text="The split test holds when the advert stays frozen." t={t} t0={A.split_w} size={24} />
              <StackLine x={24} y={538} w={1104} text="You stay accountable for every word of your work record." t={t} t0={A.account_w} size={24} />
            </div>
          </Layer>
        )}

        {/* ---- SUB (sub_w..next_start): subscribe ---- */}
        {sub && (
          <Layer t={t} t0={A.sub_w} t1={A.next_start}>
            <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
              <div style={{ position: "absolute", left: 0, top: 180, width: P.w, textAlign: "center", fontFamily: FONT_U, fontWeight: 500, fontSize: 30, color: C.ink }}>
                Practical AI tools that help with real work
              </div>
              <Btn x={316} y={240} w={520} h={88} fill={C.dark} color={C.onDark} label="Subscribe" size={40} op={ramp(t, A.sub_w, 0.2)} />
              <div style={{ position: "absolute", left: 0, top: 360, width: P.w, textAlign: "center", opacity: ramp(t, A.sub_w + 0.6, 0.2) }}>
                <Check ok={true} />
              </div>
            </div>
          </Layer>
        )}
      </div>
      {/* Disclaimer strip, below the panel (frame coords, y 906). Visible from the persona reveal. */}
      <div style={{ position: "absolute", left: 96, top: 906, width: 1152, height: 40, opacity: ramp(t, A.persona_w, 0.2) }}>
        <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.muted }}>
          Fictional persona for the demo · Match Rate is a Jobscan visualization, never an employer ATS score.
        </div>
      </div>
    </>
  );
};
