import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { ramp } from "./anim";

// The 3-step ledger: the story shape made visible. Step 1 Improve (select the bullet, click
// Improve with AI, 3 options form), Step 2 Audit (evidence rail checks every claim, the
// unsupported metric is removed), Step 3 Save (the accurate version is saved). The active
// step is ochre; a finished step is surface with a green check; an upcoming step is a
// muted outline. The three windows are { t0, t1 } segments, so the shared pre-render
// checker verifies t1 > t0 for each of them.
type Step = { t0: number; t1: number; num: string; label: string };

const Check: React.FC = () => (
  <svg width={28} height={28} viewBox="0 0 28 28" style={{ flex: "none" }}>
    <circle cx={14} cy={14} r={14} fill={C.success} />
    <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const StepLedger: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const steps: Step[] = [
    // FIX LOOP #1 (2026-12-04, frame1fps FAIL: 8s static stretch t~2-10s, max 6s):
    // step 1 activates on the spoken "Teal improves" (improve_hl 3.10s), not at open_w.
    // The ochre fill (246x90 pill) is the mid-hook beat that breaks the static stretch:
    // interval 3 gains the ledger fill on top of the button highlight, splitting the gap
    // into ~2s + ~5s. Narration = picture: the spoken "improves" lights the Improve step.
    // FIX LOOP #4 (2026-12-04, Super VL audit-15s flag repeated 3x): step 1 ENDS when
    // the 3rd suggestion lands (suggest3 14.94s < 15s), not at audit_start. The cell flips
    // to done (surface + green check) at 14.94, so the ledger itself shows "01 Improve ✓"
    // complete BEFORE the 15s mark; step 02 activates at audit_start 16.42. The step-01 /
    // step-02 boundary is now TWO discrete events (14.94 done, 16.42 start) instead of one
    // (16.42), and the 14.94-16.42 gap is a clean between-steps state (01 done, 02 upcoming).
    { t0: A.improve_hl, t1: A.suggest3, num: "01", label: "Improve" },
    { t0: A.audit_start, t1: A.save_w, num: "02", label: "Audit" },
    { t0: A.save_w, t1: A.next_start, num: "03", label: "Save" },
  ];
  const cellW = 246;
  const gap = 21;
  return (
    <div style={{ position: "absolute", left: L.ledger.x, top: L.ledger.y, width: L.ledger.w, height: L.ledger.h }}>
      {steps.map((s, i) => {
        const active = t >= s.t0 && t < s.t1;
        const done = t >= s.t1;
        const op = active ? 1 : done ? 1 : 0.85;
        return (
          <div key={s.num} style={{ position: "absolute", left: i * (cellW + gap), top: 0, width: cellW, height: L.ledger.h,
            borderRadius: 20, boxSizing: "border-box", opacity: op,
            background: active ? C.ochre : done ? C.surface : "transparent",
            border: active || done ? "none" : `2px solid ${C.pineMuted}`,
            display: "flex", alignItems: "center", paddingLeft: 20, paddingRight: 16, gap: 12 }}>
            <div style={{ fontFamily: FONT_M, fontWeight: 500, fontSize: 28,
              color: active || done ? C.ink : C.pineMuted }}>{s.num}</div>
            <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 700, fontSize: 32,
              color: active || done ? C.ink : C.pineMuted, whiteSpace: "nowrap" }}>{s.label}</div>
            {done ? <Check /> : null}
          </div>
        );
      })}
    </div>
  );
};
