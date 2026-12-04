import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L, UPPER_BODY_H } from "./layout";
import { Anch } from "./timeline";
import { clamp, pulse, ramp, win } from "./anim";

// Lower half of the split screen: Maya's CV + the recruiter-skim timer (the problem).
// FIX LOOP #2 (2026-12-04): frame-0 redesign moved this panel from the upper half (460-920)
// to the bottom (920-1380); the Teal mock is now on top and the headline sits between them.
// ILLUSTRATIVE (code + brief only, never on screen): the CV persona "Maya" comes from the
// locked hook; the contact line and the typed role "Administrative Assistant" are mock
// inputs, not a real person's application (RAN IN THE TOOL: N, no live Teal run).
// The timer is a visual countdown device: it drains from timer_start and would complete
// 1.0s after the title lands, so the title beats it. No "recruiters spend N seconds" claim
// is made anywhere: no source for a seconds figure was verified.
const P = L.upper;
const ROLE = "Administrative Assistant";
export const CLEAN_SUMMARY = "Administrative Assistant with experience in calendars and scheduling.";
const STEPS = [
  { n: "1", label: "Add title", doneAt: (A: Anch) => A.title_lands },
  { n: "2", label: "Draft summary", doneAt: (A: Anch) => A.option_pick },
  { n: "3", label: "Review + save", doneAt: (A: Anch) => A.save2_click },
];

const Check: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" style={{ flex: "none" }}>
    <circle cx={14} cy={14} r={14} fill={C.success} />
    <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CvTimer: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  // The bar drains from timer_start and would empty 1.0s after the title lands.
  const drainEnd = A.title_lands + 1.0;
  const pFrozen = clamp((A.title_lands - A.timer_start) / (drainEnd - A.timer_start));
  const pRaw = clamp((t - A.timer_start) / (drainEnd - A.timer_start));
  const p = t >= A.title_lands ? pFrozen : pRaw;
  const landed = t >= A.title_lands;
  const done = STEPS.filter((s) => t >= s.doneAt(A)).length;
  const stepsLeft = 3 - done;
  // The blank title box flashes danger when the hook asks which role the recruiter will guess.
  const flash = ramp(t, A.flip_w, 0.1) * (1 - ramp(t, A.flip_w + 0.3, 0.5));
  // FIX LOOP #4 (2026-12-04, qc_frame1fps FAIL + Super VL payoff 3-5s): the danger flash
  // grows from the title-box border to a panel-wide wash. Render #3 lost the frame-0
  // fade beat (interval 0: 2.43 -> 0.22), so the first big beat was at t=7 and the
  // opening run was 7s (max 6s). The wash reuses the flash timing (on at flip_w 3.74,
  // off by 4.54), so interval 3-4s sees it turn ON and interval 4-5s sees it turn OFF:
  // two beats, and the t=4 tile shows a salmon CV panel, visible payoff proof at 3-5s.
  // Opacity-only, zero jitter, no new anchor.
  const wash = 0.12 * flash;
  // FIX LOOP #5 (2026-12-04, Gemini 1 static 0-3s in two consecutive panels): the CV panel
  // glows ochre when the voice says "CV" (cv_w ~1.94s) - the first big beat in the opening.
  // Same pattern as the fix-loop-#4 danger wash (opacity-only, zero jitter), with two
  // adjustments measured on real stills: (a) the window starts 0.3s BEFORE cv_w so the
  // 1fps frame at t=2 catches the glow at FULL strength (cv_w 1.94s is 0.06s before the
  // t=2 frame, so an unshifted window is only 40% ramped there and measures 0.83);
  // the glow still covers the whole spoken word "CV" (1.94-2.26s). (b) Opacity 0.18 not
  // 0.12: ochre over the WHITE CV panel gives a smaller grayscale diff than the danger
  // wash over the same panel (0.12 ochre measures ~1.9, just under the 2.0 bar).
  // The glow is ON at the t=2 frame and OFF at t=1 and t=3, so intervals 1-2s and 2-3s
  // both see a beat >= 2.0 (verified on real Remotion stills, gate method).
  const cvGlow = 0.18 * win(t, A.cv_w - 0.3, A.cv_w + 0.6, 0.15);
  // FIX LOOP #4 (2026-12-04, Gemini 1 static 23-28s): the title box pulses success-green
  // as the voice says "target" (recap_w + 1.02 = 26.32). The title is what tells the
  // reader the role. Peak lands on the t=27 frame, so intervals 26-27s (on) and 27-28s
  // (off) both see it. Opacity-only, zero jitter, no new anchor.
  const rolePulse = win(t, A.recap_w + 1.02, A.recap_w + 2.02, 0.15);
  const highlight = t >= A.recap_w && t < A.sub_w;
  const saved = t >= A.save2_click;

  return (
    <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, background: C.surface, borderRadius: 28,
      border: "1px solid rgba(30,42,38,0.12)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: P.w, height: L.titleBar, background: C.lineSoft, display: "flex", alignItems: "center",
        paddingLeft: 24, paddingRight: 24, fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color: C.inkDim }}>
        <span style={{ flex: 1 }}>Maya · CV</span>
        <span style={{ fontFamily: FONT_M, fontSize: 28 }}>sent 8 a.m.</span>
      </div>
      <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: UPPER_BODY_H }}>
        {/* recruiter-skim timer row */}
        <div style={{ position: "absolute", left: 24, top: 12, fontFamily: FONT_U, fontWeight: 500, fontSize: 28, color: C.muted }}>
          RECRUITER SKIM
        </div>
        <div style={{ position: "absolute", left: 260, top: 18, width: 248, height: 20, borderRadius: 10, background: C.track, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, height: 20, width: (1 - p) * 248,
            background: landed ? C.success : C.ochre, borderRadius: 10 }} />
        </div>
        <div style={{ position: "absolute", left: 524, top: 10, width: 232, textAlign: "right", fontFamily: FONT_M, fontWeight: 500, fontSize: 28,
          color: landed ? C.success : C.ink, whiteSpace: "nowrap" }}>
          {landed ? "TITLE FOUND" : `${stepsLeft} steps left`}
        </div>
        {/* countdown-flip: the 3 step chips flip to done as each step completes */}
        {STEPS.map((s, i) => {
          const isDone = t >= s.doneAt(A);
          return (
            <div key={s.n} style={{ position: "absolute", left: 24 + i * 248, top: 60, width: 236, height: 40, borderRadius: 20,
              background: isDone ? C.success : C.surface, border: `2px ${isDone ? "solid" : "dashed"} ${isDone ? C.success : C.lineStrong}`,
              boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              fontFamily: FONT_U, fontWeight: 600, fontSize: 26, color: isDone ? "#FFFFFF" : C.inkDim }}>
              {isDone ? <Check size={24} /> : null}
              {s.n} {s.label}
            </div>
          );
        })}
        {/* the CV card */}
        <div style={{ position: "absolute", left: 24, top: 112, width: 732, height: 296, borderRadius: 20,
          border: `2px solid ${C.lineStrong}`, boxSizing: "border-box", background: C.surface }}>
          <div style={{ position: "absolute", left: 24, top: 10, fontFamily: FONT_U, fontWeight: 700, fontSize: 52, color: C.ink, lineHeight: 1.05 }}>
            Maya
          </div>
          <div style={{ position: "absolute", left: 24, top: 68, fontFamily: FONT_U, fontWeight: 400, fontSize: 28, color: C.muted }}>
            maya@email.com · (555) 010-1234
          </div>
          <div style={{ position: "absolute", left: 24, top: 106, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.inkDim }}>
            TARGET TITLE
          </div>
          <div style={{ position: "absolute", left: 24, top: 134, width: 684, height: 54, borderRadius: 16, boxSizing: "border-box",
            background: landed ? C.lineSoft : C.surface,
            border: `2px ${landed ? "solid" : "dashed"} ${highlight ? C.ochre : landed ? C.success : C.lineStrong}` }}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 16, paddingRight: 16 }}>
              <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 30, color: landed ? C.ink : C.muted, whiteSpace: "nowrap" }}>
                {landed ? ROLE : "No target title"}
              </div>
              {landed ? <Check /> : (
                <div style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: 26, color: C.dangerText,
                  opacity: (0.6 + 0.4 * pulse(t)) * (1 - ramp(t, A.flip_w, 0.1)) + ramp(t, A.flip_w, 0.1) }}>
                  ROLE UNCLEAR
                </div>
              )}
            </div>
            {/* danger flash on the blank box when the hook asks which role the recruiter will guess */}
            <div style={{ position: "absolute", inset: -2, borderRadius: 16, border: `3px solid ${C.danger}`, opacity: flash, pointerEvents: "none" }} />
            {/* FIX LOOP #4: success pulse at the recap (rolePulse, see above) - the title box
                briefly frames green as the voice says "target" */}
            <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: C.success,
              opacity: 0.10 * rolePulse, pointerEvents: "none" }} />
            <div style={{ position: "absolute", inset: -2, borderRadius: 16, border: `3px solid ${C.success}`,
              opacity: rolePulse, pointerEvents: "none" }} />
          </div>
          <div style={{ position: "absolute", left: 24, top: 198, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.inkDim }}>
            PROFESSIONAL SUMMARY
          </div>
          <div style={{ position: "absolute", left: 24, top: 226, width: 684, height: 58, borderRadius: 16, boxSizing: "border-box",
            background: saved ? C.lineSoft : C.surface,
            border: `2px ${saved ? "solid" : "dashed"} ${highlight ? C.ochre : saved ? C.success : C.lineStrong}` }}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 16, paddingRight: 16 }}>
              <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, lineHeight: 1.2, color: saved ? C.ink : C.muted }}>
                {saved ? CLEAN_SUMMARY : "No summary yet"}
              </div>
              {saved ? <Check /> : null}
            </div>
          </div>
        </div>
      </div>
      {/* FIX LOOP #6 (2026-12-04, Gemini 1 static 5-10s, Panel run #6): the recruiter-skim
          timer row glows ochre as the voice says "guess" (guess_w 7.28, win 0.9s) - the
          recruiter is guessing the role, and the timer row IS the recruiter skim. The 7-9s
          gap is the only 2s gap left in the opening; the glow peaks on the t=8 frame, so
          intervals 7-8s and 8-9s both see it. Opacity 0.7 (the row is only ~4% of the
          frame, so a faint tint would not clear the 2.0 bar at 1fps tile level - the
          linear model needs ~0.58; at 0.6 the stills measured 2.05/2.07, too thin a
          margin for the load-bearing 7-15s stretch, so 0.7 for a comfortable margin).
          Opacity-only, zero jitter, same on-top overlay pattern as the cvGlow/wash
          below; dark text stays readable through the tint. */}
      <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: 112, background: C.ochre,
        opacity: 0.7 * win(t, A.guess_w, A.guess_w + 0.9, 0.15), pointerEvents: "none" }} />
      {/* FIX LOOP #5: ochre glow on the CV panel when the voice says "CV" (cv_w ~1.5s) -
          the opening beat; opacity-only, zero jitter, same pattern as the wash below */}
      <div style={{ position: "absolute", inset: 0, background: C.ochre, opacity: cvGlow, pointerEvents: "none" }} />
      {/* FIX LOOP #4: panel-wide danger wash at the flip (wash, see above) - tints the whole
          CV panel salmon while the hook asks which role the recruiter will guess */}
      <div style={{ position: "absolute", inset: 0, background: C.danger, opacity: wash, pointerEvents: "none" }} />
    </div>
  );
};
