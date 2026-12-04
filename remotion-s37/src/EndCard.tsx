import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { Anch } from "./timeline";
import { ramp } from "./anim";

// Dark end card (DESIGN.md: dark ground for end cards). Hook callback line on top,
// then "Next", then the next-video title (exact locked LF13 title, one word per spoken
// word, anchors nt_*). Title lines at 64px: "Summary for Job Seekers:" measures 757px
// at 64px (PIL, Urbanist 700), inside the 780px safe zone; at 72px it was 852px.
export const EndCard: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  if (t < A.next_start) return null;
  const w = (k: string, text: string) => (
    <span key={k} style={{ opacity: ramp(t, A[k], 0.12), marginRight: 22 }}>{text}</span>
  );
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: C.dark, opacity: ramp(t, A.next_start, 0.25) }}>
      <div style={{ position: "absolute", left: 150, top: 520, width: 780, textAlign: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 36, lineHeight: 1.3, color: C.darkMuted }}>
        Stop listing duties
      </div>
      <div style={{ position: "absolute", left: 150, top: 640, width: 780, textAlign: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 40, color: C.darkMuted }}>Next</div>
      <div style={{ position: "absolute", left: 150, top: 710, width: 780, textAlign: "center", fontFamily: FONT_U, fontWeight: 700, fontSize: 64, lineHeight: 1.15,
        letterSpacing: "-0.02em", color: C.onDark }}>
        <div>{w("nt_teal", "Teal")}{w("nt_ai", "AI")}{w("nt_professional", "Professional")}</div>
        <div>{w("nt_summary", "Summary")}{w("nt_for", "for")}{w("nt_job", "Job")}{w("nt_seekers", "Seekers:")}</div>
        <div>{w("nt_six", "6")}{w("nt_steps", "Steps")}</div>
      </div>
      {/* FIX LOOP #3 (decision 2): Subscribe pill on the end card (Super VL: the ending
          has no CTA button). S36 precedent: ochre pill 360x80, "Subscribe" 40px bold ink,
          below the title (ends ~931), above the subtitle band (1400-1500). Visual only,
          no script change. Fades in at next_start + 0.3, fully visible by t=36. */}
      <div style={{ position: "absolute", left: 360, top: 1020, width: 360, height: 80, borderRadius: 40,
        background: C.ochre, display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: FONT_U, fontWeight: 700, fontSize: 40, color: C.ink,
        opacity: ramp(t, A.next_start + 0.3, 0.25) }}>
        Subscribe
      </div>
    </div>
  );
};
