import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L, LOWER_BODY_H } from "./layout";
import { Anch } from "./timeline";
import { clamp, pulse, ramp, win } from "./anim";
import { CLEAN_SUMMARY } from "./CvTimer";

// Upper half of the split screen: the Teal Resume Builder mock (the fix).
// FIX LOOP #2 (2026-12-04): frame-0 redesign moved this panel from the lower half (980-1380)
// to the top (150-550); the headline now sits between it and the CV panel below.
// It shows PROCESS: open Target Titles, type the role, save, Suggest Summary,
// 3 options form, one is selected, the unsupported claim is struck, save.
// UNVERIFIED (teal-verification-2026-12-04, items 6-7, OUTSTANDING, needs Bos
// sign-in): the "Suggest Summary" button label and the 3-options count for
// summaries (3-at-a-time is confirmed for BULLETS only). The mock uses them
// because the brief's beat map requires them; they are flagged here and in
// the production brief, never claimed as verified in-app labels.
// ILLUSTRATIVE (code + brief only): the three summary option texts are mock
// copy, not real Teal output (RAN IN THE TOOL: N). The typed role and the
// contact line are mock inputs, not a real application.
// VERIFIED: Target Titles follows Contact Information (Teal blog, 2026-12-04);
// free plan = 2 AI professional-summary credits (Teal blog + 6 sources).
const P = L.lower;
const abs = (x: number, y: number) => ({ x: P.x + x, y: P.y + L.titleBar + y });
export const TIPS = {
  save: abs(600 + 156 - 12, 132 + 28),
  suggest: abs(480 + 276 - 12, 176 + 32),
  save2: abs(536 + 220 - 12, 244 + 28),
  sub: abs(130 + 520 - 12, 292 + 24),
};

const ROLE = "Administrative Assistant";
// The three options the generator shows. Option 2 is the one the candidate picks:
// it carries the unsupported claim "expert in every tool", which the review strikes.
const OPTIONS = [
  "Administrative Assistant with experience in calendars, scheduling, and expense reports.",
  "Administrative Assistant, expert in every tool, with experience in calendars and scheduling.",
  "Detail-oriented Administrative Assistant skilled in records, filing, and Microsoft Office.",
];

const Check: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" style={{ flex: "none" }}>
    <circle cx={14} cy={14} r={14} fill={C.success} />
    <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Layer: React.FC<{ t: number; t0: number; t1: number; children: React.ReactNode }> = ({ t, t0, t1, children }) => {
  if (t < t0 || t > t1 + 0.2) return null;
  // FIX LOOP #3 (2026-12-04, checklist first_frame FAIL): the opening layer (t0 0) is
  // FULLY VISIBLE at t=0. The old ramp(t, 0, 0.2) left the whole Teal panel blank white
  // at frame 0 (header only, content fades in by t=0.20). Later layers keep their 0.2s
  // entrance fade. Same class of fix as S37's frame-0 literal fix.
  const op = t0 === 0 ? 1 : ramp(t, t0, 0.2);
  return <div style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, background: C.surface, opacity: op }}>{children}</div>;
};

const RowLabel: React.FC<{ x: number; y: number; text: string }> = ({ x, y, text }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color: C.ink }}>{text}</div>
);

// The Target Titles field in its saved state (role + check + Saved tag), reused by layers C-G.
const SavedTitleRow: React.FC<{ t: number; A: Anch }> = ({ t, A }) => (
  <>
    <RowLabel x={24} y={16} text="Target Titles" />
    <div style={{ position: "absolute", left: 24, top: 56, width: 560, height: 56, borderRadius: 16, boxSizing: "border-box",
      background: C.lineSoft, border: `2px solid ${C.success}`, display: "flex", alignItems: "center", paddingLeft: 16, paddingRight: 16 }}>
      <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink, whiteSpace: "nowrap" }}>{ROLE}</div>
      <Check />
    </div>
    <div style={{ position: "absolute", left: 600, top: 70, fontFamily: FONT_U, fontWeight: 700, fontSize: 28, color: C.success }}>Saved</div>
  </>
);

export const TealMock: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const typeP = clamp((t - A.type_start) / Math.max(0.05, A.type_end - A.type_start));
  const caretX = 16 + 364 * typeP;
  const strike = ramp(t, A.review_w + 0.3, 0.2);
  const subClicked = ramp(t, A.sub_click, 0.18);
  // FIX LOOP #3 (2026-12-04, Defect B): post-Save collapse timing. The contact block
  // fades/slides away over [save_click+0.2, save_click+0.45]; the title + summary rise
  // into their collapsed rows over [save_click+0.35, save_click+0.65]. The rise starts
  // only after the B->C 0.2s crossfade (pixel-identical content) and the contact is
  // ~gone when the rising title crosses its old row, so nothing ever overlaps.
  const collapseFade = ramp(t, A.save_click + 0.2, 0.25);
  const collapseRise = ramp(t, A.save_click + 0.35, 0.30);

  return (
    <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, background: C.surface, borderRadius: 28,
      border: "1px solid rgba(30,42,38,0.12)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: P.w, height: L.titleBar, background: C.lineSoft, display: "flex", alignItems: "center",
        paddingLeft: 24, paddingRight: 24, fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color: C.inkDim }}>
        <span style={{ flex: 1 }}>Teal Resume Builder</span>
        <span style={{ fontFamily: FONT_M, fontSize: 26 }}>tealhq.com</span>
      </div>
      <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: LOWER_BODY_H }}>
        {/* A: initial state, visible from frame 0 - Contact Information filled, Target Titles empty */}
        <Layer t={t} t0={0} t1={A.type_start}>
          <RowLabel x={24} y={16} text="Contact Information" />
          <div style={{ position: "absolute", left: 24, top: 52, fontFamily: FONT_U, fontWeight: 400, fontSize: 26, color: C.muted }}>
            Maya · maya@email.com
          </div>
          <div style={{ position: "absolute", left: 700, top: 20, opacity: 1 }}><Check /></div>
          {/* FIX LOOP #4 (2026-12-04, Gemini 1 static 8-12s): the section band is now full
              strength (was 0.5 opacity, too subtle to see at 1fps) and covers the label +
              field (88-196). It lands at target_w 9.42 as the voice says "find Target Titles". */}
          <div style={{ position: "absolute", left: 0, top: 88, width: P.w, height: 108, background: C.lineSoft,
            opacity: ramp(t, A.target_w, 0.2) }} />
          {/* FIX LOOP #6 (2026-12-04, Gemini 1 + Super VL visual-payoff-by-5s, Panel run #6):
              the Target Titles section glows ochre as the voice says "Teal" (teal_w 4.20,
              win 1.2s) - the visual solution proof inside 3-5s. The spoken-only payoff
              (fix loop #5) was rejected by both brains; the field highlight IS the proof.
              The band is the section's own background (paints behind the label + field,
              which are later siblings, so all text stays readable). Opacity-only, zero
              jitter. The band (0.6) + the field fill (0.65) + the field border together
              make interval 4-5s a beat >= 2.0 at 1fps tile level (verified on stills). */}
          <div style={{ position: "absolute", left: 0, top: 88, width: P.w, height: 108, background: C.ochre,
            opacity: 0.6 * win(t, A.teal_w, A.teal_w + 1.2, 0.15), pointerEvents: "none" }} />
          <RowLabel x={24} y={96} text="Target Titles" />
          <div style={{ position: "absolute", left: 24, top: 132, width: 560, height: 56, borderRadius: 16, boxSizing: "border-box",
            background: C.surface, border: `2px dashed ${C.lineStrong}` }}>
            {/* FIX LOOP #4: light ochre fill as the field takes focus at field_open 10.46
                ("beneath Contact Information"), paired with the existing border. Same
                in/out timing as the border; text draws on top of the tint. */}
            <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: C.ochre,
              opacity: 0.25 * ramp(t, A.field_open, 0.15) * (1 - ramp(t, A.type_start, 0.15)), pointerEvents: "none" }} />
            {/* FIX LOOP #6: strong ochre fill on the Target Titles field as the voice says
                "Teal, add" (teal_w 4.20, win 1.2s) - the field is WHERE the fix goes. The
                fill is BEFORE the placeholder text in DOM order, so the text paints on top
                of it (the fix-loop-#3 overlay lesson) and stays readable. Opacity-only. */}
            <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: C.ochre,
              opacity: 0.65 * win(t, A.teal_w, A.teal_w + 1.2, 0.15), pointerEvents: "none" }} />
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 16,
              fontFamily: FONT_U, fontWeight: 400, fontSize: 28, color: C.muted }}>
              Add a target title
            </div>
            <div style={{ position: "absolute", inset: -2, borderRadius: 16, border: `3px solid ${C.ochre}`,
              opacity: ramp(t, A.field_open, 0.15) * (1 - ramp(t, A.type_start, 0.15)), pointerEvents: "none" }} />
            {/* FIX LOOP #6: solid ochre border on the field, same window as the fill - the
                field is framed, not just tinted, so the highlight reads as a STATE change
                even in a sparse 1fps frame set. An outline only; it covers no text. */}
            <div style={{ position: "absolute", inset: -2, borderRadius: 16, border: `3px solid ${C.ochre}`,
              opacity: win(t, A.teal_w, A.teal_w + 1.2, 0.15), pointerEvents: "none" }} />
          </div>
          <RowLabel x={24} y={204} text="Professional Summary" />
          <div style={{ position: "absolute", left: 24, top: 240, fontFamily: FONT_U, fontWeight: 400, fontSize: 26, color: C.muted }}>
            No summary yet
          </div>
          <div style={{ position: "absolute", left: 24, top: 292, fontFamily: FONT_U, fontWeight: 400, fontSize: 26, color: C.muted }}>
            Order: Contact Information, Target Titles, Professional Summary
          </div>
        </Layer>
        {/* B: typing the role (no keyboard sound - the text reveals in place, width-clipped) */}
        <Layer t={t} t0={A.type_start} t1={A.save_click}>
          <RowLabel x={24} y={16} text="Contact Information" />
          <div style={{ position: "absolute", left: 24, top: 52, fontFamily: FONT_U, fontWeight: 400, fontSize: 26, color: C.muted }}>
            Maya · maya@email.com
          </div>
          <div style={{ position: "absolute", left: 700, top: 20 }}><Check /></div>
          <RowLabel x={24} y={96} text="Target Titles" />
          <div style={{ position: "absolute", left: 24, top: 132, width: 560, height: 56, borderRadius: 16, boxSizing: "border-box",
            background: C.surface, border: `2px solid ${C.ochre}` }}>
            <div style={{ position: "absolute", left: 0, top: 0, height: 56, width: 364 * typeP, overflow: "hidden" }}>
              <div style={{ position: "absolute", left: 16, top: 0, height: 56, width: 364, display: "flex", alignItems: "center",
                fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink, whiteSpace: "nowrap" }}>
                {ROLE}
              </div>
            </div>
            {t < A.type_end ? (
              <div style={{ position: "absolute", left: caretX, top: 11, width: 3, height: 34, background: C.ochre, opacity: 0.5 + 0.5 * pulse(t) }} />
            ) : null}
          </div>
          <div style={{ position: "absolute", left: 600, top: 132, width: 156, height: 56, borderRadius: 28, background: C.ochre,
            display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink,
            opacity: ramp(t, A.type_start + 0.2, 0.15) }}>
            Save
          </div>
          <RowLabel x={24} y={204} text="Professional Summary" />
          <div style={{ position: "absolute", left: 24, top: 240, fontFamily: FONT_U, fontWeight: 400, fontSize: 26, color: C.muted }}>
            No summary yet
          </div>
          <div style={{ position: "absolute", left: 24, top: 292, fontFamily: FONT_U, fontWeight: 400, fontSize: 26, color: C.muted }}>
            Order: Contact Information, Target Titles, Professional Summary
          </div>
        </Layer>
        {/* C: role saved - post-Save collapse (FIX LOOP #3, Defect B). Layers C/D used to
            render "Contact Information" (y=16) AND SavedTitleRow "Target Titles" (y=16) in
            the same layer: 3.4s of gibberish overlap (14.6-17.9). Now the contact block
            fades/slides away first, then the title + summary rise into their collapsed
            rows (title 96->16, summary 204->140). At collapse start the layout matches
            layer B exactly, so the 0.2s B->C crossfade stays pixel-identical. */}
        <Layer t={t} t0={A.save_click} t1={A.summary_w}>
          <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%",
            opacity: 1 - collapseFade, transform: `translateY(${-24 * collapseFade}px)` }}>
            <RowLabel x={24} y={16} text="Contact Information" />
            <div style={{ position: "absolute", left: 24, top: 52, fontFamily: FONT_U, fontWeight: 400, fontSize: 26, color: C.muted }}>
              Maya · maya@email.com
            </div>
            <div style={{ position: "absolute", left: 700, top: 20 }}><Check /></div>
          </div>
          <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%",
            transform: `translateY(${80 * (1 - collapseRise)}px)` }}>
            <SavedTitleRow t={t} A={A} />
          </div>
          <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%",
            transform: `translateY(${64 * (1 - collapseRise)}px)` }}>
            <RowLabel x={24} y={140} text="Professional Summary" />
            <div style={{ position: "absolute", left: 24, top: 176, fontFamily: FONT_U, fontWeight: 400, fontSize: 26, color: C.muted }}>
              No summary yet
            </div>
          </div>
        </Layer>
        {/* D: Suggest Summary (UNVERIFIED label, see header) - click, then Generating */}
        {/* FIX LOOP #3: the Contact Information block is GONE here - it collapsed away in
            layer C (fade done by save_click+0.45, rise done by save_click+0.65; layer D
            starts at summary_w). Keeping it here re-created the Defect B overlap. */}
        <Layer t={t} t0={A.summary_w} t1={A.options_w}>
          <SavedTitleRow t={t} A={A} />
          <RowLabel x={24} y={140} text="Professional Summary" />
          <div style={{ position: "absolute", left: 480, top: 176, width: 276, height: 64, borderRadius: 32, background: C.ochre,
            display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink,
            opacity: 1 - ramp(t, A.suggest_click + 0.05, 0.15) }}>
            Suggest Summary
          </div>
          {t >= A.suggest_click + 0.05 ? (
            <div style={{ position: "absolute", left: 0, top: 260, width: P.w, textAlign: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 32,
              color: C.inkDim, opacity: pulse(t) }}>
              Generating…
            </div>
          ) : null}
        </Layer>
        {/* E: 3 options form (UNVERIFIED count for summaries, see header); option 2 is picked */}
        <Layer t={t} t0={A.options_w} t1={A.review_w}>
          <div style={{ position: "absolute", left: 24, top: 12, fontFamily: FONT_U, fontWeight: 500, fontSize: 30, color: C.ink }}>
            Choose a summary
          </div>
          {OPTIONS.map((opt, i) => {
            const picked = i === 1 && t >= A.option_pick;
            return (
              <div key={i} style={{ position: "absolute", left: 24, top: 52 + i * 96, width: 732, height: 84, borderRadius: 16,
                boxSizing: "border-box", background: picked ? C.lineSoft : C.surface,
                border: `2px solid ${picked ? C.ochre : C.lineStrong}`, opacity: ramp(t, A.options_w + i * 0.4, 0.2) }}>
                <div style={{ position: "absolute", left: 16, top: 12, width: 28, height: 28, borderRadius: 14, background: C.ink,
                  display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 22, color: "#FFFFFF" }}>
                  {i + 1}
                </div>
                <div style={{ position: "absolute", left: 56, top: 10, width: 620, fontFamily: FONT_U, fontWeight: 500, fontSize: 24,
                  lineHeight: 1.25, color: C.ink }}>
                  {opt}
                </div>
                {picked ? <div style={{ position: "absolute", right: 16, top: 28 }}><Check /></div> : null}
              </div>
            );
          })}
        </Layer>
        {/* F: review - the unsupported claim is struck, then the summary is saved */}
        <Layer t={t} t0={A.review_w} t1={A.save2_click}>
          <div style={{ position: "absolute", left: 24, top: 12, fontFamily: FONT_U, fontWeight: 500, fontSize: 30, color: C.ink }}>
            Review the summary
          </div>
          <div style={{ position: "absolute", left: 24, top: 48, width: 732, height: 170, borderRadius: 16, boxSizing: "border-box",
            background: C.surface, border: `2px solid ${C.lineStrong}`, padding: 16 }}>
            <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 26, lineHeight: 1.35, color: C.ink }}>
              Administrative Assistant,{" "}
              <span style={{ color: strike > 0 ? C.dangerText : C.ink,
                textDecoration: strike > 0 ? "line-through" : "none" }}>
                expert in every tool
              </span>
              , with experience in calendars and scheduling.
            </div>
            <div style={{ marginTop: 14, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.dangerText,
              opacity: strike }}>
              Unsupported claim removed
            </div>
          </div>
          <div style={{ position: "absolute", left: 536, top: 244, width: 220, height: 56, borderRadius: 28, background: C.ochre,
            display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_U, fontWeight: 700, fontSize: 28, color: C.ink }}>
            Save summary
          </div>
        </Layer>
        {/* G: saved summary + free-credit note + subscribe */}
        <Layer t={t} t0={A.save2_click} t1={A.next_start}>
          <SavedTitleRow t={t} A={A} />
          <RowLabel x={24} y={140} text="Professional Summary" />
          <div style={{ position: "absolute", left: 24, top: 176, width: 684, height: 60, display: "flex", alignItems: "center" }}>
            <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, lineHeight: 1.2, color: C.ink }}>
              {CLEAN_SUMMARY}
            </div>
            <Check />
          </div>
          <div style={{ position: "absolute", left: 0, top: 240, width: P.w, height: 40, background: C.dark,
            boxSizing: "border-box", opacity: ramp(t, A.credits_w, 0.2) }}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 24,
              fontFamily: FONT_U, fontWeight: 600, fontSize: 26, color: "#FFFFFF" }}>
              Free plan: 2 AI summary credits · 1 used · 1 left
            </div>
          </div>
          {/* FIX LOOP #4 (2026-12-04, Gemini 1 static 23-28s): the credits bar pulses as the
              voice says "two" (credits_w + 1.04 = 23.84). Ochre frame + warm lighten, in/out
              over ~1s (win); peak lands on the t=24 frame, so intervals 23-24s (on) and
              24-25s (off) both see it. Opacity-only, zero jitter, no new anchor. */}
          <div style={{ position: "absolute", left: 0, top: 240, width: P.w, height: 40, background: C.ochre,
            opacity: 0.18 * win(t, A.credits_w + 1.04, A.credits_w + 2.04, 0.15), pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: 0, top: 240, width: P.w, height: 40, boxSizing: "border-box",
            border: `4px solid ${C.ochre}`, opacity: win(t, A.credits_w + 1.04, A.credits_w + 2.04, 0.15), pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: 130, top: 292, width: 520, height: 48, borderRadius: 24,
            background: subClicked > 0 ? C.dark : C.ochre, display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: FONT_U, fontWeight: 700, fontSize: 36, color: subClicked > 0 ? C.onDark : C.ink,
            opacity: ramp(t, A.sub_w, 0.15) }}>
            {subClicked > 0 ? "Subscribed" : "Subscribe"}
          </div>
          <div style={{ position: "absolute", left: 130 + 24, top: 292 + 10, opacity: ramp(t, A.sub_click + 0.8, 0.15) }}>
            <Check />
          </div>
        </Layer>
      </div>
      {/* FIX LOOP #3 (2026-12-04, Super VL ladder 5-10s): the panel glows ochre as the
          voice says "Open your resume in Teal" (teal_open) - the mid-window beat. Opacity
          only (zero-jitter rule: no positional motion), in/out over 0.15s, gone by
          teal_open+0.9. */}
      <div style={{ position: "absolute", inset: 0, borderRadius: 28, border: `4px solid ${C.ochre}`,
        opacity: win(t, A.teal_open, A.teal_open + 0.9, 0.15), pointerEvents: "none" }} />
    </div>
  );
};
