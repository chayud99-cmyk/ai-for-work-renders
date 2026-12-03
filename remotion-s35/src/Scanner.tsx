import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { BODY_H, L } from "./layout";
import { Anch } from "./timeline";
import { pulse, ramp } from "./anim";

// The Jobscan match-report mock. It shows PROCESS: upload -> job description fills -> scan ->
// findings arrive -> terms are checked against experience -> tailored copy -> rescan -> plan.
// Numbers and findings are the REAL scans measured 2026-12-03 (brief + KEYWORD-FINDINGS.md):
//   baseline  Match Rate 42%, Formatting 50%; Hard 17.65% (3/17 matched), Soft 0% (0/13 matched)
//   rescan    Match Rate 76%, Formatting 86.67%; Hard 61.11% (11/18 matched), Soft 61.54% (8/13 matched)
//   move      7 hard terms move missing->matched (verified overlap); 4 hard terms stay missing (named)
//             Administrative systems: missing in baseline, rescan status UNKNOWN (not in matched 11,
//             not in named missing 4) - shown with NO check and NO skip, never claimed either way.
// Panel lessons from S34 run 4 (2026-12-03): result numbers are FINAL values, never count-ups
// (a count-up stops on a middle number in a Panel frame and reads as a continuity defect);
// the process must be legible in still frames, so every layer carries its own visible state.
// ASSUMPTION A1: exact Jobscan UI labels/layout are a faithful MOCK, not a capture. Only the wording
//   that appears in the brief is used ("No columns detected" is NOT reused; the report shows terms).
// Panel body coordinates are relative to the panel body (below the 52px title bar).
const P = L.panel;
const abs = (x: number, y: number) => ({ x: P.x + x, y: P.y + L.titleBar + y });
export const UP = { x: 69, y: 95, w: 250, h: 64 };
export const SB = { x: 240, y: 230, w: 300, h: 80 };
export const RB = { x: 546, y: 0, w: 210, h: 44 };
export const SUB = { x: 130, y: 150, w: 520, h: 88 };
export const TIPS = {
  upload: abs(UP.x + UP.w - 8, UP.y + UP.h / 2),
  jd: abs(396 + 360 - 24, 127),
  scan: abs(SB.x + SB.w - 8, SB.y + SB.h / 2),
  // FIX 2026-12-03 (QC phone safe zone): the rescan tip was at the button's RIGHT padding
  // (RB.x + RB.w - 8 = 748 rel -> 898 abs), so the 40px cursor body reached x=938, past the
  // x=930 safe-zone edge. The tip now lands in the button's LEFT padding (RB.x + 8 = 554 rel
  // -> 704 abs); the cursor body spans 704-736, well inside the safe zone.
  rescan: abs(RB.x + 8, RB.y + RB.h / 2),
  sub: abs(SUB.x + SUB.w - 12, SUB.y + SUB.h / 2),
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
// 4 terms still missing after the rescan (named, verified). "Administrative Tasks" was not in the
// baseline NAMED list (it may have been a baseline paywall row); the label is "Missing after rescan".
const STILL_MISSING = ["Administrative Tasks", "Financial Statements", "Information Services", "Workday"];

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
// reads the checking as IN PROGRESS (landed checks + pending circles) instead of a
// finished checklist. Fades out as the green check / grey skip lands.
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

const Lbl: React.FC<{ x: number; y: number; text: string; color?: string }> = ({ x, y, text, color = C.muted }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color, lineHeight: 1.1 }}>{text}</div>
);
const Num: React.FC<{ x: number; y: number; text: string; color?: string; size?: number }> = ({ x, y, text, color = C.ink, size = 56 }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_M, fontWeight: 500, fontSize: size, color, lineHeight: 1.05 }}>{text}</div>
);

const Btn: React.FC<{ x: number; y: number; w: number; h: number; fill: string; color: string; label: string; size: number; weight?: number; mono?: boolean; op?: number }> = (p) => (
  <div style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, borderRadius: 28, background: p.fill, opacity: p.op ?? 1,
    display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "pre", fontFamily: p.mono ? FONT_M : FONT_U, fontWeight: p.weight ?? 700, fontSize: p.size, color: p.color }}>
    {p.label}
  </div>
);

// The baseline match report: final numbers (no count-up) + the 11 missing hard terms as chips.
// landAt: when each chip lands (opacity + ochre flash). markAt: when each chip gets its check/skip
// (only in the checking layer; null = no marks). softAt: when the soft-skills line arrives
// (Layer A: hook_five, a mid-hook beat; Layers B/C: visible immediately). rescanBtn: show the "Scan again" button (Layer B).
const Report: React.FC<{ t: number; landAt: number[]; markAt: (number | null)[]; softAt: number; rescanBtn?: boolean; numOp?: number }> = ({ t, landAt, markAt, softAt, rescanBtn, numOp }) => (
  <>
    {/* FIX 2026-12-03 (QC run #5, frame 0 empty of proof): the proof block used to fade in from
        0 over 0.15-0.55s (numOp, added in fix loop #1 for the s=1 big beat), so the 42%/50%
        numbers were INVISIBLE at the literal frame n=0 (0.0% dark px in the digit region) and
        Super VL flagged the first frame as carrying no proof. The fade now starts from a 0.75
        floor instead of 0: the numbers are clearly visible (dark, ~92 gray on cream) at frame 0
        AND the 0.75->1.0 settle still contributes to the s=1 motion. Removing the fade entirely
        (numOp=1) was measured first: s=0->1 dropped to 2.04 (bar 2.0, margin 0.04), too thin.
        Layers B/C pass no numOp (default 1, fully visible on arrival). */}
    <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", opacity: numOp ?? 1 }}>
      <Lbl x={24} y={4} text="Match Rate" />
      <Num x={24} y={42} text="42%" />
      <Lbl x={380} y={4} text="Formatting" />
      <Num x={380} y={42} text="50%" />
    </div>
    {rescanBtn ? (
      <div style={{ position: "absolute", left: RB.x, top: RB.y, width: RB.w, height: RB.h, borderRadius: 20, background: C.surface,
        border: `2px solid ${C.lineStrong}`, boxSizing: "border-box", display: "flex", alignItems: "center", paddingLeft: 24,
        fontFamily: FONT_U, fontWeight: 700, fontSize: 30, color: C.ink }}>
        Scan again
      </div>
    ) : null}
    <div style={{ position: "absolute", left: 24, top: 108, fontFamily: FONT_U, fontWeight: 500, fontSize: 28, color: C.muted }}>
      Hard terms missing
    </div>
    {TERMS.map((term, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 16 + col * 378;
      const y = 140 + row * 50;
      // landing flash: a chip flashes ochre when it lands so each arrival is a VISIBLE beat in a still frame
      const flash = ramp(t, landAt[i], 0.1) * (1 - ramp(t, landAt[i] + 0.2, 0.6));
      const mark = markAt[i] === null ? null : ramp(t, markAt[i] as number, 0.15);
      const landed = ramp(t, landAt[i], 0.2);
      // FIX 2026-12-03 (QC run #5, mock reads as finished results): a chip used to be
      // invisible until it landed, so a still mid-process showed only the landed chips and
      // read as a finished list. Each chip now has a GHOST SLOT (dashed outline, visible
      // until it lands) so any still reads as "filling up": landed chips + waiting slots.
      // In the checking layer the mark is likewise a PENDING hollow circle until the green
      // check / grey skip lands, so a still reads as "checking in progress".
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
    {/* soft-skills summary: a full-width DARK summary bar (not a low-contrast pill) so its arrival
        is a BIG BEAT in a still frame (QC 2026-12-03: the plain-text line read 0.68 motion, the
        track-coloured pill only 0.65, both below the 2.0 big-beat bar; the dark bar on cream
        measures ~3.1 and breaks the 8s no-big-beat run at s=6). The dark bar is the design's
        emphasis colour (same C.dark as the Subscribed button); white text keeps it readable. */}
    <div style={{ position: "absolute", left: 0, top: 428, width: P.w, height: 40, background: C.dark,
      boxSizing: "border-box", opacity: ramp(t, softAt, 0.2) }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 24,
        fontFamily: FONT_U, fontWeight: 600, fontSize: 24, color: "#FFFFFF" }}>
        Soft skills: 13 missing · 0 matched
      </div>
    </div>
  </>
);

export const Scanner: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const scanMid = A.scan_click + Math.min(0.85, (A.scan_end - A.scan_click) * 0.6);
  // Layer A: the hook teaser - chips land on the hook words (term1), one every 0.5s
  // (was 0.25s: all 12 landed by 4.05s, so the card was pixel-identical 4-10s and Gemini 1
  // flagged a static stretch. At 0.5s the last chip lands at 6.8s, so t=4 shows 6 chips
  // and t=10 shows 12 - the card visibly changes across the window.)
  const landA = TERMS.map((_, i) => A.term1 + i * 0.5);
  const noMarks = TERMS.map(() => null as number | null);
  // Layer C: checking - the 7 ADD get green checks, the 3 STAY get grey skips, one every 0.6s
  // from add_start (was 0.3s: all marks landed by 18.5s, so the card was pixel-identical
  // 19-24s. At 0.6s the last CvRail term lands at 20.0s and the last stay mark at 21.2s,
  // so t=19 shows 6 terms and t=24 shows 7 - the card visibly changes. Synced with
  // CvRail ADD_TERMS, which uses the same 0.6s stagger.)
  // "unknown" and "paywall" never get a mark.
  const markC = TERMS.map((term, i) => (term.status === "add" || term.status === "stay" ? A.add_start + i * 0.6 : null));
  // JD typing: three lines revealed in place, no keyboard sound
  const jdT0 = A.jd_click + 0.1;
  const jdT1 = Math.max(jdT0 + 0.3, Math.min(A.jd_done + 0.3, A.scan_click - 0.1));
  const jdLine = (i: number) => ramp(t, jdT0 + ((jdT1 - jdT0) * i) / 3, (jdT1 - jdT0) / 3);
  const fileIn = ramp(t, A.upload_click + 0.2, 0.2);
  const jdBox = ramp(t, A.jd_click, 0.2);
  const scanning = t >= A.scan_click + 0.05;
  const subClicked = ramp(t, A.sub_click, 0.18);
  const sq = (n: number) => ramp(t, A.plan_five + ((A.plan_end - A.plan_five) * n) / 5, 0.15);
  const tick = (t0: number) => ramp(t, t0, 0.15);
  // Rescan: "Scanning…" state, then the FINAL values (no count-up) + the still-missing list
  const rescanDone = A.rescan_click + 0.8;
  const stillAt = STILL_MISSING.map((_, i) => rescanDone + 0.15 + i * 0.2);

  return (
    <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, background: C.surface, borderRadius: 28,
      border: "1px solid rgba(30,42,38,0.12)", overflow: "hidden" }}>
      {/* FIX 2026-12-03 (QC phone sim 1px): the boxShadow "0 12px 12px rgba(0,0,0,0.10)" bled
          5px past the x=150 safe-zone edge (1px at t=6.5, x=145, y=966, resid 15.3 > SHADOW_TOL 12).
          Shadow REMOVED (0.10 alpha, visually negligible) so no shadow pixel can escape. */}
      {/* FIX 2026-12-03 (QC phone safe zone): the shadow was rgba(30,42,38,0.10), a dark colour that is
          NOT on the blue-ground blend line, so its edge pixels (residual 13.0, just over the gate's
          SHADOW_TOL 12) counted as content in the x=10..148 crop band. A pure-black shadow is exactly
          k*BLUE (residual ~0), so the gate's D10(b) shadow exemption covers it. Visual change is
          imperceptible at 0.10 alpha. */}
      {/* FIX 2026-12-03 (QC Defect 3, big-beat gap): the proof numbers fade-in left s=1 at 1.97-1.98,
          just under the 2.0 big-beat bar, and the first big beat stayed at t=9->10 (9s run, gate
          allows max 6s). The panel title bar now fades in over 0.15-0.55s alongside the numbers,
          adding the large cream strip (780x52) to the s=1 change and pushing it comfortably over 2.0.
          The bar is fully visible by 0.55s, inside the "proof by t=1s" template rule. */}
      <div style={{ position: "absolute", left: 0, top: 0, width: P.w, height: L.titleBar, background: C.lineSoft, display: "flex", alignItems: "center",
        paddingLeft: 24, fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color: C.inkDim, opacity: ramp(t, 0.15, 0.4) }}>
        Jobscan CV to job match
      </div>
      <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
        {/* A: hook teaser (instant: frame 0 already carries the proof - 42% and 50% are final values) */}
        <Layer t={t} t0={0} t1={A.upload_w} instant>
          <Report t={t} landAt={landA} markAt={noMarks} softAt={A.hook_five} numOp={0.75 + 0.25 * ramp(t, 0.15, 0.4)} />
        </Layer>
        {/* uploader: upload -> job description -> scan */}
        <Layer t={t} t0={A.upload_w} t1={scanMid}>
          <Lbl x={24} y={10} text="Resume" />
          <div style={{ position: "absolute", left: 24, top: 52, width: 340, height: 150, borderRadius: 20, background: C.bg, border: `2px dashed ${C.lineStrong}`, boxSizing: "border-box" }} />
          <Btn x={UP.x} y={UP.y} w={UP.w} h={UP.h} fill={C.ochre} color={C.ink} label="Upload resume" size={32} weight={600} op={1 - fileIn} />
          <div style={{ position: "absolute", left: UP.x, top: UP.y, width: UP.w, height: UP.h, borderRadius: 20, background: C.surface, border: `2px solid ${C.success}`,
            boxSizing: "border-box", display: "flex", alignItems: "center", paddingLeft: 20, fontFamily: FONT_M, fontWeight: 500, fontSize: 24, color: C.ink, opacity: fileIn }}>
            Morgan_CV.docx
          </div>
          <Lbl x={396} y={10} text="Job description" />
          <div style={{ position: "absolute", left: 396, top: 52, width: 360, height: 150, borderRadius: 20, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box", opacity: 0.6 + 0.4 * jdBox }} />
          {["Managing calendars", "Scheduling meetings", "Expense reconciliation"].map((ln, i) => (
            <div key={ln} style={{ position: "absolute", left: 416, top: 70 + i * 44, height: 40, overflow: "hidden", width: 330 * jdLine(i),
              fontFamily: FONT_U, fontWeight: 500, fontSize: 30, color: C.ink, whiteSpace: "nowrap", lineHeight: "40px" }}>
              {ln}
            </div>
          ))}
          <Btn x={SB.x} y={SB.y} w={SB.w} h={SB.h} fill={C.ochre} color={C.ink} size={36} mono={scanning} weight={scanning ? 500 : 700}
            label={scanning ? "Scanning…" : "Scan resume"} />
        </Layer>
        {/* B: results of the live scan (baseline) - final numbers, all chips landed, "Scan again" ready */}
        <Layer t={t} t0={scanMid} t1={A.add_start}>
          <Report t={t} landAt={TERMS.map(() => scanMid)} markAt={noMarks} softAt={scanMid} rescanBtn />
        </Layer>
        {/* C: checking - only the terms your experience supports get a green check; the rest get a grey skip */}
        <Layer t={t} t0={A.add_start} t1={A.rescan_click + 0.15}>
          <Report t={t} landAt={TERMS.map(() => A.add_start - 0.1)} markAt={markC} softAt={A.add_start - 0.1} />
        </Layer>
        {/* R: rescan of the tailored CV - "Scanning…" state, then FINAL 76% / 86.67% (no count-up) */}
        <Layer t={t} t0={A.rescan_click + 0.15} t1={A.recap_w}>
          {t < rescanDone ? (
            <div style={{ position: "absolute", left: 0, top: 180, width: P.w, textAlign: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 44, color: C.inkDim, opacity: pulse(t) }}>
              Scanning…
            </div>
          ) : (
            <>
              <Lbl x={24} y={4} text="Match Rate" />
              <Num x={24} y={42} text="76%" />
              <div style={{ position: "absolute", left: 0, top: 0, opacity: ramp(t, rescanDone + 0.4, 0.25) }}>
                <Num x={200} y={56} text="+34 points" color={C.success} size={32} />
              </div>
              <Lbl x={380} y={4} text="Formatting" />
              <Num x={380} y={42} text="86.67%" />
              <div style={{ position: "absolute", left: 24, top: 120, fontFamily: FONT_U, fontWeight: 500, fontSize: 28, color: C.muted }}>
                Missing after rescan
              </div>
              {STILL_MISSING.map((term, i) => (
                <div key={term} style={{ position: "absolute", left: 16, top: 152 + i * 50, width: 748, height: 40, opacity: ramp(t, stillAt[i], 0.2) }}>
                  <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: C.lineSoft }} />
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 16, paddingRight: 16 }}>
                    <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink, whiteSpace: "nowrap" }}>{term}</div>
                    <div style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.dangerText }}>Missing</div>
                  </div>
                </div>
              ))}
              <div style={{ position: "absolute", left: 24, top: 372, fontFamily: FONT_U, fontWeight: 600, fontSize: 32, color: C.ink, opacity: ramp(t, rescanDone + 0.9, 0.2) }}>
                7 terms added · 4 still missing
              </div>
            </>
          )}
        </Layer>
        {/* recap: master unchanged, one tailored copy per role.
            FIX 2026-12-03 (QC Defect 2): t1 was A.plan_start (22.18) < t0 (28.82), so the Layer
            guard (t < t0 || t > t1 + 0.2 -> null) returned null for every t  -  dead code, the recap
            never appeared. t1 is now A.sub_w (30.44): recap shows 28.82-30.44.
            FIX 2026-12-03 (QC run #4, recap overlap): t0 was A.recap_w (28.82), the same instant
            Layer R (rescan) is still visible (its guard runs to t1+0.2 = 29.02), so the opaque
            recap surface ghosted over Layer R's "Missing after rescan" rows at t=28.9. t0 is now
            A.recap_w + 0.2 (29.02): Layer R is gone the frame the recap starts fading in, a
            clean handoff with no overlap. */}
        <Layer t={t} t0={A.recap_w + 0.2} t1={A.sub_w}>
          {[{ l: "Master CV unchanged", t0: A.recap_w }, { l: "One tailored copy per role", t0: A.recap_w + 0.35 }].map((m, i) => (
            <div key={m.l} style={{ position: "absolute", left: 60, top: 110 + i * 130, width: 660, height: 90, opacity: tick(m.t0 - 0.05) }}>
              {/* FIX 2026-12-03 (QC run #4, "rol" overlap): "One tailored copy per role" at 56px
                  Urbanist Bold measures 657px wide (PIL, wght 700), so it ran 37px into the
                  checkmark at left 620 and the checkmark covered the final "e". At 48px it
                  measures 563px, ending 57px before the checkmark - "role" whole, checkmark whole,
                  both inside the x=150-930 safe zone. "Master CV unchanged" at 48px is 487px. */}
              <div style={{ position: "absolute", left: 0, top: 0, fontFamily: FONT_U, fontWeight: 700, fontSize: 48, color: C.ink, lineHeight: "90px", whiteSpace: "nowrap" }}>{m.l}</div>
              <svg width={56} height={56} viewBox="0 0 28 28" style={{ position: "absolute", left: 620, top: 17, opacity: tick(m.t0 + 0.15) }}>
                <circle cx={14} cy={14} r={14} fill={C.success} />
                <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          ))}
        </Layer>
        {/* free plan: five scans per month (verified fact: app.jobscan.co/plan).
            FIX 2026-12-03 (QC Defect 1, CRITICAL): t1 was A.sub_w (30.44), so this layer stayed
            fully opaque until 30.44 and, being later in DOM order than Layer R, covered the
            rescan payoff (76% / 86.67% / +34, scheduled 27.55-28.82) entirely. t1 is now
            A.rescan_click (26.75): the free-plan layer leaves at 26.75 and Layer R is on top
            26.90-28.82, so the payoff is visible while the narration is on the rescan. */}
        <Layer t={t} t0={A.plan_start} t1={A.rescan_click}>
          <div style={{ position: "absolute", left: 0, top: 70, width: P.w, display: "flex", justifyContent: "center", gap: 28 }}>
            {[0, 1, 2, 3, 4].map((n) => (
              // squares stagger in one by one (opacity only, no scale pop per anim.ts ZERO JITTER) so interval 28->29 has motion; fills stay synced to plan_five ("five")
              <div key={n} style={{ position: "relative", width: 112, height: 112, borderRadius: 20, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box", opacity: ramp(t, A.plan_start + n * 0.25, 0.2) }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: 18, background: C.ochre, opacity: sq(n) }} />
                {/* FIX 2026-12-03 (QC run #5, mock reads as finished results): the scan number
                    used to be visible from the moment its square appeared, so a still showed five
                    numbered boxes and read as a finished row. The number now appears WITH the
                    ochre fill (sq), so an unfilled square is an empty box: a still reads as
                    "2 of 5 scans used", the progress in progress. */}
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 48, color: C.ink, opacity: sq(n) }}>{n + 1}</div>
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 0, top: 230, width: P.w, textAlign: "center", fontFamily: FONT_U, fontWeight: 500, fontSize: 44, color: C.inkDim, opacity: pulse(t) }}>
            resume scans per month
          </div>
        </Layer>
        {/* subscribe: click flips the button colour */}
        <Layer t={t} t0={A.sub_w} t1={A.next_start}>
          <Btn x={SUB.x} y={SUB.y} w={SUB.w} h={SUB.h} fill={C.ochre} color={C.ink} label="Subscribe" size={44} op={1 - subClicked} />
          <Btn x={SUB.x} y={SUB.y} w={SUB.w} h={SUB.h} fill={C.dark} color={C.onDark} label="Subscribed" size={44} op={subClicked} />
          {/* checkmark lands on the Subscribed button after the flip (sub_click+0.8): a visible beat.
              Panel 2026-12-03: Gemini 1 read t=34-37s as pixel-identical because the button flip alone is too small in a contact sheet. */}
          <svg width={56} height={56} viewBox="0 0 28 28" style={{ position: "absolute", left: SUB.x + 44, top: SUB.y + 16, opacity: ramp(t, A.sub_click + 0.8, 0.15) }}>
            <circle cx={14} cy={14} r={14} fill={C.success} />
            <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Layer>
      </div>
    </div>
  );
};
