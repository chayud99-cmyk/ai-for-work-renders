import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT_S } from "./tokens";
import { REQUIRED, P18Props, guard } from "./timeline";
import { clamp, easeOut, ramp, win, pulse } from "./anim";

// P18 — 's Gravesande ball + ring (thermal expansion). Flat 2D cartoon, pure
// Remotion divs/SVG, no images, no Veo, 0 Flow credits.
// Geometry (1080x1920): ring centre (540, 880), outer 340x90, rim 26 px.
// Ball diameter 210 (r 105): TOP centre y=620, RING_REST y=730 (sits on the
// ring), TABLE_REST y=1395 (table top y=1500). Ring inner opening 288 px wide
// > ball 210 px, so the drop-through reads. Ball is drawn BEFORE the ring so
// the rim overlaps the ball bottom — it passes THROUGH, and sits IN the ring.
// Every time below is an anchor from timeline.json (whisper words.json).
// Safe zone: ALL text inside x=150-930; captions (burned post-render) at y~1300.

const CX = 540;
const BALL_R = 105;
const TOP_Y = 620;
const RING_Y = 730;
const TABLE_Y = 1395;
const RING_CY = 880;

const easeIn = (x: number) => x * x;

// Ball centre-Y. Drops accelerate (ease-in); rests are exact constants.
// Fade-out happens at the TABLE, fade-in at the TOP (the reset is invisible).
const ballY = (t: number, A: Record<string, number>): number => {
  if (t < A.cold_w) return TOP_Y;
  if (t < A.cold_land) return TOP_Y + (TABLE_Y - TOP_Y) * easeIn(ramp(t, A.cold_w, A.cold_land - A.cold_w));
  if (t < 4.0) {
    // cold rest on the table, one small bounce right after landing
    const b = t < A.cold_land + 0.22 ? -20 * Math.sin(Math.PI * ramp(t, A.cold_land, 0.22)) : 0;
    return TABLE_Y + b;
  }
  if (t < 4.22) return TABLE_Y; // fading out at the bottom
  if (t < A.hot_w + 0.44) return TOP_Y; // fading in at the top (hot)
  if (t < A.hot_stuck) return TOP_Y + (RING_Y - TOP_Y) * easeIn(ramp(t, A.hot_w + 0.44, A.hot_stuck - (A.hot_w + 0.44)));
  if (t < A.cool_w) return RING_Y;
  if (t < A.cool_land) return RING_Y + (TABLE_Y - RING_Y) * easeIn(ramp(t, A.cool_w, A.cool_land - A.cool_w));
  if (t < 18.3) {
    const b = t < A.cool_land + 0.3 ? -20 * Math.sin(Math.PI * ramp(t, A.cool_land, 0.3)) : 0;
    return TABLE_Y + b;
  }
  if (t < 18.6) return TABLE_Y; // fading out at the bottom
  return TOP_Y; // micro-loop: back to the opening pose for the replay
};

// Ball opacity: fades out at the bottom, fades in at the top (reset beats).
const ballOp = (t: number, A: Record<string, number>): number => {
  let op = 1;
  op *= 1 - ramp(t, 4.0, 0.22);
  op = Math.max(op, ramp(t, A.hot_w, 0.38));
  if (t >= 18.3) op = t < 18.6 ? 1 - ramp(t, 18.3, 0.3) : ramp(t, 18.6, A.end_last - 18.6);
  return clamp(op);
};

// 0 = cold brass, 1 = hot orange. Heats up from the reset until the ball
// settles on the ring (hot_settle), cools from cool_w.
const hot = (t: number, A: Record<string, number>): number =>
  ramp(t, A.hot_w, A.hot_settle - A.hot_w) * (1 - ramp(t, A.cool_w, 0.32));

const Pill: React.FC<{ y: number; op: number; bg: string; fg: string; fontSize: number; children: React.ReactNode }> =
  ({ y, op, bg, fg, fontSize, children }) => (
    <div style={{
      position: "absolute", left: 0, top: y, width: 1080, display: "flex", justifyContent: "center",
      opacity: op, pointerEvents: "none",
    }}>
      <div style={{
        background: bg, color: fg, fontFamily: FONT_S, fontWeight: 800, fontSize,
        padding: "14px 34px", borderRadius: 999, lineHeight: 1.15, whiteSpace: "nowrap",
        boxShadow: "0 6px 18px rgba(30,42,38,0.18)",
      }}>{children}</div>
    </div>
  );

const Label: React.FC<{ y: number; op: number; fontSize: number; color: string; children: React.ReactNode }> =
  ({ y, op, fontSize, color, children }) => (
    <div style={{
      position: "absolute", left: 0, top: y, width: 1080, textAlign: "center",
      fontFamily: FONT_S, fontWeight: 800, fontSize, color, opacity: op, pointerEvents: "none",
    }}>{children}</div>
  );

export const P18: React.FC<P18Props> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const A = React.useMemo(() => guard(tl.anchors), [tl]);
  REQUIRED.forEach((k) => A[k]); // fail-fast on any missing anchor at frame 0

  const y = ballY(t, A);
  const op = ballOp(t, A);
  const h = hot(t, A);
  const waveOp = h * pulse(t, 2.0, 0.55); // heat shimmer: opacity pulse only, never moves

  // State badge: DINGIN (cold) / PANAS (hot). BOLA KUNINGAN label owns y=170 for the hook only.
  const dingin = clamp(t < A.hot_w ? (t < A.cold_w ? 0 : 1 - ramp(t, A.hot_w, 0.2)) : ramp(t, A.cool_w, 0.2));
  const panas = h;

  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {/* table */}
      <div style={{ position: "absolute", left: 0, top: 1500, width: 1080, height: 420, background: C.table }} />
      <div style={{ position: "absolute", left: 0, top: 1500, width: 1080, height: 8, background: C.tableEdge }} />

      {/* stand: post + arm holding the ring */}
      <div style={{ position: "absolute", left: 920, top: 700, width: 26, height: 800, background: C.stand }} />
      <div style={{ position: "absolute", left: 700, top: 867, width: 246, height: 26, background: C.stand }} />

      {/* heat waves above the ball (opacity only) */}
      <svg width={360} height={120} viewBox="0 0 360 120"
        style={{ position: "absolute", left: CX - 180, top: y - BALL_R - 130, opacity: waveOp }}>
        <path d="M60 110 Q75 80 60 50 Q45 20 60 0" fill="none" stroke="#E4572E" strokeWidth={9} strokeLinecap="round" />
        <path d="M180 110 Q195 80 180 50 Q165 20 180 0" fill="none" stroke="#E4572E" strokeWidth={9} strokeLinecap="round" />
        <path d="M300 110 Q315 80 300 50 Q285 20 300 0" fill="none" stroke="#E4572E" strokeWidth={9} strokeLinecap="round" />
      </svg>

      {/* ball: cold brass + hot overlay cross-faded in place */}
      <div style={{ position: "absolute", left: CX - BALL_R, top: y - BALL_R, width: BALL_R * 2, height: BALL_R * 2, opacity: op }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: C.brass, border: `6px solid ${C.brassDark}`, boxSizing: "border-box" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: C.brassHot, border: `6px solid #9A3D16`, boxSizing: "border-box", opacity: h }} />
        <div style={{ position: "absolute", left: 34, top: 26, width: 62, height: 40, borderRadius: "50%", background: "rgba(255,255,255,0.38)" }} />
      </div>

      {/* expansion outline: dashed circle slightly larger than the ball (cartoon
          visualisation of +0,07 mm — the real growth is invisible, the dashed
          ring + number pill say so; the narration states the real number) */}
      <div style={{
        position: "absolute", left: CX - 118, top: y - 118, width: 236, height: 236,
        borderRadius: "50%", border: "5px dashed #B23A1C", boxSizing: "border-box",
        opacity: win(t, A.alpha_w, A.grow_end) * (0.55 + 0.45 * easeOut(ramp(t, A.alpha_w, 0.5))),
      }} />

      {/* ring (drawn AFTER the ball: the rim overlaps the ball = through / in the ring) */}
      <div style={{
        position: "absolute", left: CX - 170, top: RING_CY - 45, width: 340, height: 90,
        borderRadius: "50%", border: `26px solid ${C.ring}`, boxSizing: "border-box",
        boxShadow: "inset 0 0 0 3px rgba(0,0,0,0.12)",
      }} />
      <div style={{
        position: "absolute", left: CX - 170, top: RING_CY - 45, width: 340, height: 90,
        borderRadius: "50%", border: `26px solid transparent`, boxSizing: "border-box",
        borderBottomColor: C.ringDark, opacity: 0.55,
      }} />

      {/* labels: BOLA KUNINGAN owns y=170 for the hook (hook_start..hook_end, fully visible at frame 0) */}
      <Label y={170} op={t >= A.hook_start ? 1 - ramp(t, A.hook_end, 0.15) : 0} fontSize={46} color={C.ink}>BOLA KUNINGAN</Label>
      <Pill y={150} op={dingin} bg={C.info} fg={C.onInfo} fontSize={46}>DINGIN</Pill>
      <Pill y={150} op={panas} bg={C.danger} fg={C.onInfo} fontSize={46}>PANAS</Pill>
      <Label y={1000} op={1} fontSize={44} color={C.muted}>CINCIN</Label>

      {/* number pills, each timed to its spoken word */}
      <Pill y={320} op={win(t, A.alpha_w, A.alpha_end)} bg={C.pillWhite} fg={C.ink} fontSize={60}>19×10⁻⁶ /°C</Pill>
      <Pill y={320} op={win(t, A.size_w, A.size_end)} bg={C.pillWhite} fg={C.ink} fontSize={60}>38 mm</Pill>
      <Pill y={320} op={win(t, A.grow_w, A.grow_end)} bg={C.ochre} fg={C.ink} fontSize={60}>+0,07 mm</Pill>
      <Pill y={1180} op={win(t, A.tight_w, A.tight_end)} bg={C.pillWhite} fg={C.ink} fontSize={52}>PAS · TANPA CELAH</Pill>

      {/* CTA */}
      <Pill y={320} op={ramp(t, A.cta_w, 0.2)} bg={C.ochre} fg={C.ink} fontSize={68}>MUAI atau TETAP?</Pill>
    </AbsoluteFill>
  );
};
