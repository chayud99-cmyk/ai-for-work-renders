import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { pulse, ramp } from "./anim";

// The LEFT plane: the survey. Generic summary card (frame 0) + conflict stamp,
// two fictional profile chips, the retail quote, then the evidence audit matrix
// (Chapter 4) and the Subscribe button. All profiles are FICTIONAL demo profiles,
// never testimonials. Panel-local coordinates (800x600); rotation comes from the parent.
const P = L.left;
const abs = (x: number, y: number) => ({ x: P.x + x, y: P.y + y });
export const TIPS = {
  sub: abs(16 + 140, 520 + 26),
};

const Check: React.FC<{ ok: boolean }> = ({ ok }) => (
  <svg width={26} height={26} viewBox="0 0 28 28" style={{ flex: "none" }}>
    <circle cx={14} cy={14} r={14} fill={ok ? C.success : C.lineStrong} />
    {ok ? (
      <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M8 14 L20 14" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" />
    )}
  </svg>
);

export const SurveyPlane: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const subbed = t >= A.sub_click;
  // Chapter 5 plain-language revision: at plain_w the generic opening visibly
  // becomes the revised plain version (see the card below). Instant step, no ramp.
  const revised = t >= A.plain_w;
  return (
    <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h,
      transform: `rotate(${P.rot}deg)`, background: C.surface, borderRadius: 28,
      border: "1px solid rgba(30,42,38,0.12)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: P.w, height: L.titleBar, background: C.lineSoft,
        display: "flex", alignItems: "center", paddingLeft: 24,
        fontFamily: FONT_U, fontWeight: 500, fontSize: 28, color: C.inkDim }}>
        The opening paragraph, fictional demo
      </div>
      {/* Generic summary card: visible from frame 0 (the hook visual). At plain_w
        (Chapter 5, "Use plain language") it visibly becomes the revised plain-language
        opening - the fix for the 22s static stretch at 359-380s (qc_frame1fps --kind
        long, run 1): the quote + label swap and the background lightens in ONE instant
        step at plain_w, so the whole change falls in a single 1s interval. A ramp would
        split it across two intervals and stay below the 2.0 big-beat bar (the headline
        ramp at plain_w measured only 1.94). The revised text is OPTION A's text verbatim
        (the selected summary, now plain). NOTE: no badge/pill here - a "REVISED" pill was
        tried and removed, the TOO GENERIC stamp covers this card's bottom-right. */}
      <div style={{ position: "absolute", left: 24, top: 72, width: 752, height: 150, borderRadius: 20,
        background: revised ? C.surface : C.track, padding: 18, boxSizing: "border-box" }}>
        <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 24, lineHeight: 1.35, color: C.ink }}>
          {revised
            ? "“Administrative support professional: records, appointment coordination, document preparation.”"
            : "“Hardworking professional with excellent communication and organisational skills, seeking a challenging opportunity.”"}
        </div>
        <div style={{ marginTop: 10, fontFamily: FONT_M, fontWeight: 500, fontSize: 20, color: C.muted }}>
          {revised ? "ADMIN ASSISTANT - AFTER" : "ADMIN ASSISTANT - BEFORE"}
        </div>
      </div>
      {/* Conflict stamp: TOO GENERIC lands when the narration names the gap. Pulsing = living motion. */}
      <div style={{ position: "absolute", left: 520, top: 178, width: 240, height: 48, borderRadius: 24,
        background: C.danger, display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: FONT_U, fontWeight: 700, fontSize: 26, color: "#FFFFFF",
        transform: "rotate(-6deg)", opacity: ramp(t, A.generic_w, 0.2) * pulse(t, 2.7, 0.8) }}>
        TOO GENERIC
      </div>
      {/* Two fictional profile chips. */}
      <div style={{ position: "absolute", left: 24, top: 238, width: 364, height: 64, borderRadius: 16,
        background: C.lineSoft, padding: 10, boxSizing: "border-box", opacity: ramp(t, A.ex1_w, 0.2) }}>
        <div style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: 22, color: C.ink }}>Admin assistant</div>
        <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 20, color: C.muted }}>targets Office Coordinator</div>
      </div>
      <div style={{ position: "absolute", left: 412, top: 238, width: 364, height: 64, borderRadius: 16,
        background: C.lineSoft, padding: 10, boxSizing: "border-box", opacity: ramp(t, A.ex2_w, 0.2) }}>
        <div style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: 22, color: C.ink }}>Retail supervisor</div>
        <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 20, color: C.muted }}>targets Operations Coordinator</div>
      </div>
      {/* Retail quote: holds the matrix slot until Chapter 4. */}
      <div style={{ position: "absolute", left: 24, top: 318, width: 752, height: 120, borderRadius: 20,
        background: C.track, padding: 18, boxSizing: "border-box",
        opacity: (1 - ramp(t, A.audit_w, 0.2)) * ramp(t, A.ex2_quote, 0.2) }}>
        <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 24, lineHeight: 1.35, color: C.ink }}>
          “Experienced team player with a passion for success.”
        </div>
        <div style={{ marginTop: 10, fontFamily: FONT_M, fontWeight: 500, fontSize: 20, color: C.muted }}>
          RETAIL SUPERVISOR - BEFORE
        </div>
      </div>
      {/* Evidence audit matrix: replaces the retail quote in Chapter 4. */}
      <div style={{ position: "absolute", left: 24, top: 318, width: 752, height: 190, opacity: ramp(t, A.audit_w, 0.2) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: FONT_M, fontWeight: 500, fontSize: 22, color: C.pine }}>
          <span style={{ width: 12, height: 12, borderRadius: 6, background: C.ochre, opacity: pulse(t, 1.6, 0.5), display: "inline-block" }} />
          EVIDENCE AUDIT: CLAIM vs CV
        </div>
        {[
          { claim: "Hardworking professional", verdict: "NO EVIDENCE", ok: false, at: A.audit_w },
          { claim: "Target: Office Coordinator", verdict: "MATCHES GOAL", ok: true, at: A.title_w },
          { claim: "Records, appointments", verdict: "BACKED BY CV", ok: true, at: A.skill_w },
          { claim: "Transformed office efficiency", verdict: "NO RECORD: DELETE", ok: false, at: A.metrics_w },
        ].map((r) => (
          <div key={r.claim} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8,
            opacity: ramp(t, r.at, 0.2) }}>
            <Check ok={r.ok} />
            <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 23, color: C.ink, whiteSpace: "nowrap", overflow: "hidden" }}>
              {r.claim}
            </div>
            <div style={{ fontFamily: FONT_M, fontWeight: 500, fontSize: 20, color: r.ok ? C.success : C.dangerText, whiteSpace: "nowrap" }}>
              {r.verdict}
            </div>
          </div>
        ))}
      </div>
      {/* Subscribe button (Ch6). */}
      <div style={{ position: "absolute", left: 16, top: 520, width: 280, height: 52, borderRadius: 26,
        background: subbed ? C.success : C.dark, display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
        fontFamily: FONT_U, fontWeight: 700, fontSize: 26, color: "#FFFFFF" }}>
        {subbed ? <Check ok /> : null}
        {subbed ? "Subscribed" : "Subscribe"}
      </div>
      <div style={{ position: "absolute", left: 316, top: 532, fontFamily: FONT_M, fontWeight: 500, fontSize: 20,
        color: C.muted, opacity: ramp(t, A.sub_w, 0.2) }}>
        More AI workflows for job seekers
      </div>
    </div>
  );
};
