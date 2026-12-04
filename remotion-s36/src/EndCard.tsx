import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { Anch } from "./timeline";
import { ramp } from "./anim";

// Dark end card (DESIGN.md: dark ground for end cards). Hook callback line on top,
// then "Next", then the next-video title (exact locked LF13 title, one word per spoken word, anchors nt_*).
export const EndCard: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  if (t < A.next_start) return null;
  const w = (k: string, text: string) => (
    <span key={k} style={{ opacity: ramp(t, A[k], 0.12), marginRight: 18 }}>{text}</span>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: C.dark, opacity: ramp(t, A.next_start, 0.25) }}>
      <div style={{ position: "absolute", left: 150, top: 480, width: 780, textAlign: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 36, lineHeight: 1.3, color: C.darkMuted }}>
        No target title, role unclear
      </div>
      <div style={{ position: "absolute", left: 150, top: 600, width: 780, textAlign: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: C.darkMuted }}>Next</div>
      <div style={{ position: "absolute", left: 150, top: 670, width: 780, textAlign: "center", fontFamily: FONT_U, fontWeight: 700, fontSize: 64, lineHeight: 1.15,
        letterSpacing: "-0.02em", color: C.onDark }}>
        <div>{w("nt_teal", "Teal")}{w("nt_ai", "AI")}{w("nt_professional", "Professional")}</div>
        <div>{w("nt_summary", "Summary")}{w("nt_for", "for")}{w("nt_job", "Job")}{w("nt_seekers", "Seekers:")}</div>
        <div>{w("nt_six", "6")}{w("nt_steps", "Steps")}</div>
      </div>
      {/* FIX LOOP #4 (2026-12-04, Super VL ending CTA): a Subscribe pill on the end card.
          The spoken Subscribe CTA lives at 29.14-31.26, but the end card (31.26-35.78)
          showed only the next title. The last frame a viewer sees now carries one clear
          action. Visual only, no script change. Ochre pill on the dark card, below the
          title (ends ~892), above the subtitle band (1400-1500). */}
      <div style={{ position: "absolute", left: 360, top: 1020, width: 360, height: 80, borderRadius: 40,
        background: C.ochre, display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: FONT_U, fontWeight: 700, fontSize: 40, color: C.ink,
        opacity: ramp(t, A.next_start + 0.3, 0.25) }}>
        Subscribe
      </div>
    </div>
  );
};
