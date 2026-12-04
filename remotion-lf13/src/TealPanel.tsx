import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { pulse, ramp } from "./anim";

// The RIGHT plane: the Teal Resume Builder mock, recreated from Teal's Help Center docs
// + official tutorial videos as reference. Labels "Suggest Summary" / "Use Professional Summary"
// and the "3 options" count are UNVERIFIED live (see production-brief-lf13.md) and are shown
// as the locked script words them. Correct site: tealhq.com (teal.co is a parked domain).
// All profiles are FICTIONAL demo profiles, never testimonials.
// Panel-local coordinates (864x600); rotation comes from the parent.
// Frame 0 shows the three options FORMING (dashed cards + pulsing dots) beside the generic
// summary; the real option texts land at three_w (Chapter 3).
const P = L.right;
const abs = (x: number, y: number) => ({ x: P.x + x, y: P.y + y });
export const TIPS = {
  add: abs(48 + 180, 200 + 26),
  suggest: abs(48 + 150, 268 + 26),
  use: abs(480 + 168, 268 + 26),
};

const Check: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" style={{ flex: "none" }}>
    <circle cx={14} cy={14} r={14} fill={C.success} />
    <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Btn: React.FC<{ x: number; y: number; w: number; h: number; fill: string; color: string; label: string; size: number; op?: number }> = (p) => (
  <div style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, borderRadius: 26, background: p.fill,
    opacity: p.op ?? 1, display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap",
    fontFamily: FONT_U, fontWeight: 700, fontSize: p.size, color: p.color }}>
    {p.label}
  </div>
);

const OPTIONS = [
  { tag: "OPTION A", text: "Administrative support professional: records, appointment coordination, document preparation." },
  { tag: "OPTION B", text: "Results-focused professional who transformed office efficiency." },
  { tag: "OPTION C", text: "Operations coordinator: team coordination, stock monitoring, shift reporting." },
];

export const TealPanel: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const generating = t >= A.suggest_click && t < A.three_w;
  const real = t >= A.three_w;
  const saved = t >= A.lock_w;
  return (
    <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h,
      transform: `rotate(${P.rot}deg)`, background: C.surface, borderRadius: 28,
      border: "1px solid rgba(30,42,38,0.12)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: P.w, height: L.titleBar, background: C.pine,
        display: "flex", alignItems: "center", paddingLeft: 24 }}>
        <div style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: 28, color: "#FFFFFF" }}>Teal Resume Builder</div>
        <div style={{ marginLeft: 16, fontFamily: FONT_M, fontWeight: 500, fontSize: 20, color: C.onDark, opacity: 0.8 }}>tealhq.com</div>
        <div style={{ marginLeft: "auto", marginRight: 20, height: 36, paddingLeft: 16, paddingRight: 16, borderRadius: 18,
          background: C.ochre, display: "flex", alignItems: "center",
          fontFamily: FONT_M, fontWeight: 500, fontSize: 20, color: C.ink, whiteSpace: "nowrap",
          opacity: ramp(t, A.credits_w, 0.2) }}>
          2 AI SUMMARY CREDITS
        </div>
      </div>
      {/* Resume sections above the summary: Contact Information, then Target Titles. */}
      <div style={{ position: "absolute", left: 24, top: 72, display: "flex", alignItems: "center", gap: 10,
        opacity: ramp(t, A.bring_w, 0.2) }}>
        <Check />
        <div style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 24, color: C.ink }}>Contact Information</div>
        <div style={{ fontFamily: FONT_M, fontWeight: 500, fontSize: 20, color: C.muted }}>imported</div>
      </div>
      <div style={{ position: "absolute", left: 24, top: 110, display: "flex", alignItems: "center", gap: 10,
        opacity: ramp(t, A.bring_w, 0.2) }}>
        <Check />
        <div style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 24, color: C.ink }}>Target Titles</div>
        <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.pine,
          opacity: ramp(t, A.target_w, 0.2) }}>Office Coordinator</div>
      </div>
      {/* Professional Summaries section. */}
      <div style={{ position: "absolute", left: 24, top: 158, fontFamily: FONT_U, fontWeight: 700, fontSize: 28,
        color: C.ink, opacity: ramp(t, A.profsec_w, 0.2) }}>
        Professional Summaries
      </div>
      <div style={{ opacity: ramp(t, A.profsec_w, 0.2) }}>
        <Btn x={48} y={200} w={360} h={52} fill={C.pine} color="#FFFFFF" label="Add Professional Summary" size={24} />
      </div>
      <div style={{ position: "absolute", left: 428, top: 214, fontFamily: FONT_M, fontWeight: 500, fontSize: 20,
        color: C.success, opacity: ramp(t, A.add_click + 0.35, 0.2) }}>
        Section ready
      </div>
      <div style={{ opacity: ramp(t, A.add_w, 0.2) }}>
        <Btn x={48} y={268} w={300} h={52} fill={C.ochre} color={C.ink} label="Suggest Summary" size={24} />
      </div>
      {/* Generating indicator: pulsing dots, no keyboard SFX, silent by design. */}
      {generating ? (
        <div style={{ position: "absolute", left: 368, top: 282, display: "flex", alignItems: "center", gap: 8,
          fontFamily: FONT_M, fontWeight: 500, fontSize: 22, color: C.muted }}>
          Generating
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 10, height: 10, borderRadius: 5, background: C.ochre, display: "inline-block",
              opacity: 0.4 + 0.6 * pulse(t + i * 0.5, 1.5, 0) }} />
          ))}
        </div>
      ) : null}
      {/* Use Professional Summary: appears once an option is selected (Chapter 5). */}
      <div style={{ opacity: ramp(t, A.select_w, 0.2) }}>
        {saved ? (
          <div style={{ position: "absolute", left: 480, top: 268, width: 336, height: 52, borderRadius: 26,
            background: C.success, display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
            fontFamily: FONT_U, fontWeight: 700, fontSize: 24, color: "#FFFFFF" }}>
            <Check />
            Saved
          </div>
        ) : (
          <Btn x={480} y={268} w={336} h={52} fill={C.pine} color="#FFFFFF" label="Use Professional Summary" size={22} />
        )}
      </div>
      {/* Three option cards: FORMING at frame 0 (dashed + pulsing dots), REAL text from three_w. */}
      {OPTIONS.map((o, i) => {
        const y = 340 + i * 68;
        const formAt = [A.opt_w, A.opt_w + 0.7, A.opt_w + 1.4][i];
        return (
          <div key={o.tag} style={{ position: "absolute", left: 48, top: y, width: 768, height: 64, borderRadius: 16,
            boxSizing: "border-box", overflow: "hidden",
            background: real ? C.lineSoft : "transparent",
            border: real ? `2px solid ${i === 0 && t >= A.select_w ? C.success : C.lineStrong}` : `2px dashed ${C.lineStrong}`,
            opacity: ramp(t, formAt, 0.2) }}>
            <div style={{ position: "absolute", left: 16, top: 0, height: 64, display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ fontFamily: FONT_M, fontWeight: 500, fontSize: 20, color: C.pine, whiteSpace: "nowrap" }}>{o.tag}</div>
              {real ? (
                <div style={{ width: 520, fontFamily: FONT_U, fontWeight: 500, fontSize: 20, lineHeight: 1.25, color: C.ink }}>
                  {o.text}
                </div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: FONT_M, fontWeight: 500,
                  fontSize: 20, color: C.muted }}>
                  Forming
                  {[0, 1, 2].map((d) => (
                    <span key={d} style={{ width: 8, height: 8, borderRadius: 4, background: C.ochre, display: "inline-block",
                      opacity: 0.4 + 0.6 * pulse(t + d * 0.5, 1.5, 0) }} />
                  ))}
                </div>
              )}
            </div>
            {real && i === 0 && t >= A.select_w ? (
              <div style={{ position: "absolute", right: 12, top: 14, height: 36, paddingLeft: 12, paddingRight: 12,
                borderRadius: 18, background: C.success, display: "flex", alignItems: "center",
                fontFamily: FONT_U, fontWeight: 700, fontSize: 18, color: "#FFFFFF" }}>
                SELECTED
              </div>
            ) : null}
            {real && i === 1 && t >= A.transformed_w ? (
              <div style={{ position: "absolute", right: 12, top: 14, height: 36, paddingLeft: 12, paddingRight: 12,
                borderRadius: 18, background: C.danger, display: "flex", alignItems: "center",
                fontFamily: FONT_U, fontWeight: 700, fontSize: 18, color: "#FFFFFF" }}>
                NO RECORD
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
