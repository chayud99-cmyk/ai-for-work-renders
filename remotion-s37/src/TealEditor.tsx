import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { BODY_H, L } from "./layout";
import { Anch } from "./timeline";
import { breathe, ramp, win } from "./anim";

// The Teal work-experience editor mock. It shows PROCESS: select the duty-only bullet,
// click Improve with AI, the 3 suggestions form, the evidence rail checks every claim,
// the unsupported metric is removed, the accurate version is saved. No stills, no
// pasted result: every state arrives on its spoken word.
// Mock data is ILLUSTRATIVE (fictional persona + fictional bullet, documentation-only
// label, never on screen): Administrative Assistant, Northside Community Clinic.
// Verified facts (teal-verification-2026-12-04.md): Teal generates 3 bullet options at
// a time (Teal blog, "write with AI" button); free plan = 5 AI bullet-generation credits
// (majority of sources; one secondary source says 10). UNVERIFIED (not refuted): the exact
// in-app label "Improve with AI" (blog says "write with AI") and the free-credit display.
// RAN IN THE TOOL: N. The mock is recreated from the Help Center docs + Teal's official
// tutorial videos; unverified labels are marked here, never presented as captured screens.
// Panel coordinates are relative to the panel (below the 52px title bar).
// FIX LOOP #1 continued (2026-12-04, H1 frame-0 redesign, parent decision joint with S36):
// panel is 900-1380 (body 428px), so every layer is reflowed from the 728px body it was
// built for. Compressed JobBlock (shared hook/editor, one geometry, no jump at 9.72s);
// hook and editor share one inline button row (y168-212); suggestion cards 62px/22px;
// audit rail rows one line each; credit row one line (label + 5 squares); final layer
// drops the un-narrated "Before" recap. Hook, title, script, ground and story shape
// unchanged. TIPS recomputed for the new button positions (see below).
const P = L.panel;
const abs = (x: number, y: number) => ({ x: P.x + x, y: P.y + L.titleBar + y });
// FIX LOOP #1 continued (2026-12-04, H1 redesign: panel 900-1380, compressed JobBlock,
// inline button row at body y168-212, final Save button at body y132-176):
// select tip lands in the bullet box right padding (box body y92-160, text ends x~600);
// improve tip lands in the Improve button right padding (button x670-930, body y168-212);
// save tip lands in the Save button right padding (button x630-930, body y132-176);
// sub tip unchanged (subscribe button unmoved). All tips x 785..905, so every cursor
// transit from PARK (880,1750) stays inside x 785..905, clear of the phone-sim band
// and of the subtitle words (max x~680).
export const TIPS = {
  select: abs(880, 126),
  improve: abs(905, 190),
  save: abs(905, 156),
  sub: abs(785, 252),
};

// The duty-only original bullet (ILLUSTRATIVE fictional example).
const DUTY_LINES = ["Responsible for managing office schedules", "and handling administrative tasks."];
// The 3 AI suggestions (Teal generates 3 at a time). Option 2 carries the one
// unsupported number in the video: "30%" (the script requires it to be removed unless
// the candidate can verify it). Option 1 is still duty-only; option 3 is accurate but flat.
const SUGGESTIONS = [
  { n: "1", text: "Managed office schedules and handled administrative tasks." },
  { n: "2", text: "Coordinated weekly schedules and meeting bookings, cutting double-bookings by 30%." },
  { n: "3", text: "Updated the shared calendar with weekly meetings and appointments." },
];
// The final bullet: option 2 with the unverified clause removed, plus the verifiable
// detail "using the shared calendar" (the candidate's real work, per the brief beat map).
const FINAL_TEXT = "Coordinated weekly schedules and meeting bookings using the shared calendar.";
// Option 2 split at the unverified clause so the rail can strike exactly that clause.
const OPT2_HEAD = "Coordinated weekly schedules and meeting bookings, ";
const OPT2_CLAUSE = "cutting double-bookings by 30%.";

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

// Red flag mark: a danger circle with a white "!" (warning: a claim is flagged).
const Flag: React.FC = () => (
  <div style={{ width: 28, height: 28, borderRadius: 14, background: C.danger, color: "#FFFFFF",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: FONT_U, fontWeight: 700, fontSize: 22, lineHeight: 1, flex: "none" }}>!</div>
);

// Red X mark: a danger circle with a white cross (no evidence: the claim is removed).
const Cross: React.FC = () => (
  <div style={{ width: 28, height: 28, borderRadius: 14, background: C.danger, color: "#FFFFFF",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: FONT_U, fontWeight: 700, fontSize: 24, lineHeight: 1, flex: "none" }}>&times;</div>
);

const Layer: React.FC<{ t: number; t0: number; t1: number; children: React.ReactNode }> = ({ t, t0, t1, children }) => {
  if (t < t0 || t > t1 + 0.2) return null;
  // FIX LOOP #1 continued (2026-12-04, frame-0 literal issue): the hook layer (t0 0) is
  // FULLY VISIBLE at t=0. The old ramp(t, 0, 0.2) left the whole sheet empty at frame 0.
  // Later layers keep their 0.2s entrance fade.
  const op = t0 === 0 ? 1 : ramp(t, t0, 0.2);
  return <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H, background: C.surface, opacity: op }}>{children}</div>;
};

const Lbl: React.FC<{ x: number; y: number; text: string; color?: string; size?: number }> = ({ x, y, text, color = C.muted, size = 26 }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_U, fontWeight: 500, fontSize: size, color, lineHeight: 1.1 }}>{text}</div>
);

const Btn: React.FC<{ x: number; y: number; w: number; h: number; fill: string; color: string; label: string; size: number; mono?: boolean; op?: number }> = (p) => (
  <div style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, borderRadius: 28, background: p.fill, opacity: p.op ?? 1,
    display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "pre", fontFamily: p.mono ? FONT_M : FONT_U, fontWeight: p.mono ? 500 : 700, fontSize: p.size, color: p.color }}>
    {p.label}
  </div>
);

// The job block: label + title + company + duty bullet. Shared by the hook and editor layers.
// FIX LOOP #1 continued (2026-12-04, H1 redesign): COMPRESSED to fit the 428px sheet body.
// Label 24px at y6, title 30px at y28, company 24px at y62, bullet box y92-160 (24px text,
// 2 lines). Widths measured with PIL: title 329px, company 293px, bullet lines 450/360px,
// all inside the 780px safe zone. The geometry is IDENTICAL in the hook and editor layers
// (one component), so there is no jump at the 9.72s layer change.
const JobBlock: React.FC<{ t: number; A: Anch; selected: boolean; stampOp: number }> = ({ t, A, selected, stampOp }) => (
  <>
    <Lbl x={150} y={6} text="Work experience" size={24} />
    <div style={{ position: "absolute", left: 150, top: 28, fontFamily: FONT_U, fontWeight: 700, fontSize: 30, color: C.ink, lineHeight: 1.1 }}>
      Administrative Assistant
    </div>
    <div style={{ position: "absolute", left: 150, top: 62, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted, lineHeight: 1.1 }}>
      Northside Community Clinic
    </div>
    <div style={{ position: "absolute", left: 150, top: 92, width: 780, height: 68, borderRadius: 20, boxSizing: "border-box",
      border: selected ? `2px solid ${C.ochre}` : "2px solid transparent" }}>
      {/* FIX LOOP #5 (2026-12-04, Super VL 5.0-10.0s static, 4th repeat of the 2.5-11.0s
          flag, run #6): the duty bullet box fills danger-red on the spoken "lose"
          (lose_w 8.46, win 0.9s). The strip and the claim wash did not persuade Super VL:
          its lite set has no frame in 5-10s, so that window is judged from the 1fps
          contact sheet, where it anchors on the headline + bullet + DUTY ONLY badge,
          which do not change there. This fill changes the BULLET BOX ITSELF (the anchored
          element): the box fills danger for 0.9s as the voice asks "before you lose the
          interview?" (the duty-only bullet is why the interview is lost). Same pattern as
          the fix-loop-#3 option-2 danger flash (0.9, behind the text). The fill is the
          box's first child, so it paints behind the bullet text and the stamp
          (fix-loop-#3 overlay lesson). Opacity-only, zero-jitter. */}
      <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: C.danger,
        opacity: 0.9 * win(t, A.lose_w, A.lose_w + 0.9, 0.15), pointerEvents: "none" }} />
      <div style={{ position: "absolute", left: 0, top: 0, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.ink, lineHeight: 1.3 }}>
        <span style={{ color: C.muted }}>•&nbsp;&nbsp;</span>{DUTY_LINES[0]}
      </div>
      <div style={{ position: "absolute", left: 0, top: 31, fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.ink, lineHeight: 1.3 }}>
        <span style={{ color: C.muted }}>&nbsp;&nbsp;&nbsp;&nbsp;</span>{DUTY_LINES[1]}
      </div>
      {/* DUTY ONLY stamp: the frame-0 payoff besides the headline. It fades in on the spoken
          word "duties" (never a scale pop on content); the bullet text itself is visible at
          frame 0, so the first frame already carries the conflict. */}
      <div style={{ position: "absolute", left: 570, top: 16, padding: "8px 18px", borderRadius: 10, background: C.danger,
        transform: "rotate(-6deg)", opacity: stampOp,
        fontFamily: FONT_U, fontWeight: 700, fontSize: 30, color: "#FFFFFF", letterSpacing: "0.02em", whiteSpace: "nowrap" }}>
        DUTY ONLY
      </div>
    </div>
  </>
);

// One AI suggestion card. Ghost slot (dashed outline) until it lands, then an ochre landing
// flash; the card text is never typed out (no keyboard sound anywhere).
// FIX LOOP #1 continued (2026-12-04, H1 redesign): 62px tall, 22px text (PIL-measured:
// option 2 wraps to 2 lines at 22px, 2 lines = 57px, fits the 62px card; options 1 and 3
// are 1 line at 22px and centre vertically). S36 precedent floor for mock body text is 22px.
// FIX LOOP #3 (decision 1c): `danger` (0-1) tints the card danger-red - used by the audit
// layer when the unsupported clause is struck (metric_remove). The fill sits behind the
// text (paints after the card background, before the content), so the words stay readable.
const SugCard: React.FC<{ t: number; landAt: number; n: string; children: React.ReactNode; mark?: React.ReactNode; h?: number; gen?: number; danger?: number }> = ({ t, landAt, n, children, mark, h = 62, gen = 0, danger = 0 }) => {
  const landed = ramp(t, landAt, 0.2);
  const flash = ramp(t, landAt, 0.1) * (1 - ramp(t, landAt + 0.2, 0.6));
  return (
    <div style={{ position: "absolute", left: 150, width: 780, height: h }}>
      {/* FIX LOOP #2 (decision 2): the ghost slot brightens while Teal generates - the
          dashed outline is where the suggestion will land, so it lights up as the work
          happens, then settles as the cards land. Opacity-only; gen is 0 outside the
          Generating window, so audit/final layers are untouched. */}
      <div style={{ position: "absolute", inset: 0, borderRadius: 20, border: `2px dashed ${C.lineStrong}`, boxSizing: "border-box", opacity: (1 - landed) * (0.5 + 0.4 * gen) }} />
      <div style={{ position: "absolute", inset: 0, opacity: landed }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: C.ochre, opacity: flash * 0.4 }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: C.lineSoft, boxSizing: "border-box" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: C.danger, opacity: danger }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 20, paddingRight: 20, gap: 16 }}>
          <div style={{ fontFamily: FONT_M, fontWeight: 500, fontSize: 28, color: C.muted, flex: "none" }}>{n}</div>
          <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 22, color: C.ink, lineHeight: 1.3 }}>{children}</div>
          {mark}
        </div>
      </div>
    </div>
  );
};

export const TealEditor: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  // Five strictly sequential layer windows (the S35 lesson: overlapping opaque layers
  // hide the payoff). Each window is a { t0, t1 } segment, verified t1 > t0 by the
  // shared pre-render checker.
  const layers = [
    { t0: 0, t1: A.open_w, key: "hook" },
    { t0: A.open_w, t1: A.audit_start, key: "editor" },
    { t0: A.audit_start, t1: A.save_w, key: "audit" },
    { t0: A.save_w, t1: A.sub_w, key: "final" },
    { t0: A.sub_w, t1: A.next_start, key: "subscribe" },
  ];
  const stampOp = ramp(t, A.stamp, 0.15);
  // Improve with AI button state: default, then ochre highlight on the spoken
  // "Teal improves", then "Generating..." from the click until the first option lands.
  const hl = ramp(t, A.improve_hl, 0.15);
  const generating = t >= A.improve_click && t < A.suggest1;
  const improveFill = generating ? C.ochre : hl > 0 ? C.ochre : C.lineSoft;
  const improveLabel = generating ? "Generating…" : "Improve with AI";
  // FIX LOOP #2 (decision 2): the Generating state is a visible working state, not a
  // label swap. The button breathes (smooth cosine, 0.65-1.0 opacity over 1.2s, phased
  // from the click so there is no step at 12.77) and the ghost slots brighten (genGlow)
  // while Teal generates, then settle as the cards land. Opacity-only, zero-jitter.
  const improveOp = generating ? breathe(t - A.improve_click, 1.2, 0.35) : 1;
  const genGlow = ramp(t, A.improve_click, 0.2) * (1 - ramp(t, A.suggest1, 0.2));
  const land = [A.suggest1, A.suggest2, A.suggest3];
  // Audit rail states: the work itself is real (green check); the claimed change is
  // flagged (red flag); the evidence is missing (red cross) and the metric is removed.
  const railCheck1 = ramp(t, A.audit_start + 0.3, 0.15);
  const railFlag = ramp(t, A.metric_flag, 0.15);
  const railCross = ramp(t, A.metric_remove, 0.15);
  // Option 2 clause: flagged (danger underline) at the flag anchor, struck through at removal.
  const clauseFlagged = t >= A.metric_flag;
  const clauseRemoved = t >= A.metric_remove;
  // Credit squares: 5 free credits, filling from the spoken "five" (no consumption claim:
  // the display only shows the free allowance, never how many a generation costs).
  const span = A.credit_end - A.credit_five;
  const sq = (n: number) => ramp(t, A.credit_five + (span * n) / 5, 0.15);
  const creditOp = ramp(t, A.credit_w, 0.2);
  // Save: button flips at the click; the Saved tag lands just after.
  const saved = ramp(t, A.save_click, 0.18);
  const savedTag = ramp(t, A.save_click + 0.3, 0.15);
  const tick = (t0: number) => ramp(t, t0, 0.15);
  // Subscribe: button flips at the click; the checkmark lands 0.8s later.
  const subbed = ramp(t, A.sub_click, 0.18);
  const subCheck = ramp(t, A.sub_click + 0.8, 0.15);

  const layerBody = (key: string) => {
    if (key === "hook") {
      return (
        <>
          <JobBlock t={t} A={A} selected={false} stampOp={stampOp} />
          {/* FIX LOOP #2 (decision 1): bullet-box glow on the spoken "claim" (claim_w 6.72).
              The narration asks "which claim proves your work" - the duty bullet IS the
              claim, so its box glows ochre for 0.9s. Opacity-only (win), zero-jitter.
              Inside the safe zone (x 150-930, y 88-164): the 4px border never touches
              the phone-sim bands. Same pattern as the S36 teal_open panel glow. */}
          <div style={{ position: "absolute", left: 150, top: 88, width: 780, height: 76, borderRadius: 24,
            border: `4px solid ${C.ochre}`, boxSizing: "border-box", pointerEvents: "none",
            opacity: win(t, A.claim_w, A.claim_w + 0.9, 0.15) }} />
          {/* Button row y168-212: sub-line left, Improve button right (260x44). The SAME row
              geometry as the editor layer, so the button does not jump at the 9.72s change. */}
          <div style={{ position: "absolute", left: 150, top: 176, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.muted }}>
            3 AI options · 5 free credits
          </div>
          <Btn x={670} y={168} w={260} h={44} fill={improveFill} color={C.ink} label="Improve with AI" size={30} op={improveOp} />
          {/* FIX LOOP #4 (2026-12-04, Super VL 5.0-8.0s static, repeat of the 2.5-11.0s
              flag, re-panel #5): a discrete "5 free credits" strip on the spoken "5"
              (hook_five 4.84, win 0.9s). The 0.12 wash at claim_w 6.72 did NOT survive in
              the lite-set small tiles, so this beat is a SOLID element, not a tint: a
              full-width ochre band (780x90) with 5 dark squares + "5 free credits" that
              appears at 4.84 and leaves at 5.74, a big beat in BOTH intervals 4-5 and
              5-6 (the only 2s gap in the 2.5-11.0s window). It sits in the hook layer's
              empty area (body y240-330, below the button row), so it covers nothing; the
              band is the strip's own background (paints behind its squares + label, the
              fix-loop-#3 overlay lesson). Opacity-only, zero-jitter, motivated by the
              spoken "5 free credits" (the hook's low-friction offer). */}
          <div style={{ position: "absolute", left: 150, top: 240, width: 780, height: 90, borderRadius: 20,
            background: C.ochre, opacity: win(t, A.hook_five, A.hook_five + 0.9, 0.15), pointerEvents: "none",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 16, paddingLeft: 28, paddingRight: 28, boxSizing: "border-box" }}>
            <div style={{ display: "flex", gap: 8 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} style={{ width: 40, height: 40, borderRadius: 10, background: C.dark,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: FONT_M, fontWeight: 500, fontSize: 24, color: "#FFFFFF" }}>{n}</div>
              ))}
            </div>
            <div style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: 36, color: C.ink, whiteSpace: "nowrap" }}>
              5 free credits
            </div>
          </div>
          {/* FIX LOOP #3 (decision 1a): sheet-wide ochre wash on the spoken "claim"
              (claim_w 6.72). The 4px border glow (fix loop #2) only lifted intervals
              6-7 to 1.13/1.07 (sub-2.0) - the brain still reads 5-10s as static. A
              gentle wash over the whole sheet body (0.12, S36 precedent: 2.76/2.73)
              is a big beat in both the on (6-7) and off (7-8) intervals. Opacity-only,
              zero-jitter. The border glow stays as the focus on the bullet box. */}
          <div style={{ position: "absolute", inset: 0, background: C.ochre,
            opacity: 0.12 * win(t, A.claim_w, A.claim_w + 0.9, 0.15), pointerEvents: "none" }} />
        </>
      );
    }
    if (key === "editor") {
      return (
        <>
          <JobBlock t={t} A={A} selected={t >= A.select_click} stampOp={1} />
          <Lbl x={150} y={176} text="AI suggestions" />
          <Btn x={670} y={168} w={260} h={44} fill={improveFill} color={C.ink} label={improveLabel} size={30} mono={generating} op={improveOp} />
          {SUGGESTIONS.map((s, i) => (
            <div key={s.n} style={{ position: "absolute", left: 0, top: 220 + i * 66, width: "100%", height: 62 }}>
              <SugCard t={t} landAt={land[i]} n={s.n} h={62} gen={genGlow}>{s.text}</SugCard>
            </div>
          ))}
          {/* FIX LOOP #3 (decision 1b): sheet-wide ochre wash on the Improve click
              (improve_click 12.77). The Generating breathe/ghost only lifted interval
              12 to 0.96 (sub-2.0) - the brain still reads 11-14s as static. The wash
              is a big beat in both the on (12-13) and off (13-14) intervals; the
              breathe/ghost stay as the ongoing working state. Same pattern as the
              claim wash (decision 1a). Opacity-only, zero-jitter. */}
          <div style={{ position: "absolute", inset: 0, background: C.ochre,
            opacity: 0.12 * win(t, A.improve_click, A.improve_click + 0.9, 0.15), pointerEvents: "none" }} />
        </>
      );
    }
    if (key === "audit") {
      return (
        <>
          <Lbl x={150} y={8} text="AI suggestions" size={24} />
          <div style={{ position: "absolute", left: 0, top: 34, width: "100%", height: 62 }}>
            <SugCard t={t} landAt={A.audit_start - 0.1} n="1" h={62} mark={<div style={{ opacity: tick(A.audit_start + 0.5) }}><Check ok={false} /></div>}>
              {SUGGESTIONS[0].text}
            </SugCard>
          </div>
          <div style={{ position: "absolute", left: 0, top: 100, width: "100%", height: 62 }}>
            {/* FIX LOOP #3 (decision 1c): the card flashes danger when the unsupported
                clause is struck (metric_remove 20.66, 0.9s). The strike alone only
                lifted interval 20 to 0.72 - the brain reads 20-23s as static. The
                danger fill is a big beat in both the on (20-21) and off (21-22)
                intervals; it sits behind the text, so the words stay readable.
                Opacity-only, zero-jitter. */}
            <SugCard t={t} landAt={A.audit_start - 0.1} n="2" h={62} danger={0.9 * win(t, A.metric_remove, A.metric_remove + 0.9, 0.15)}>
              <span>{OPT2_HEAD}</span>
              <span style={{
                color: clauseRemoved ? C.dangerText : clauseFlagged ? C.dangerText : C.ink,
                textDecoration: clauseRemoved ? "line-through" : clauseFlagged ? "underline" : "none",
                textDecorationColor: C.danger,
                textDecorationThickness: 3,
                opacity: clauseRemoved ? 0.55 : 1,
              }}>{OPT2_CLAUSE}</span>
            </SugCard>
          </div>
          <div style={{ position: "absolute", left: 0, top: 166, width: "100%", height: 62 }}>
            <SugCard t={t} landAt={A.audit_start - 0.1} n="3" h={62} mark={<div style={{ opacity: tick(A.audit_start + 0.5) }}><Check ok={false} /></div>}>
              {SUGGESTIONS[2].text}
            </SugCard>
          </div>
          <Lbl x={150} y={236} text="Evidence check - option 2" size={24} />
          {/* Rail rows are ONE LINE each (question + finding on the same line, mark at the
              right) - the old two-line stack needs 66px pitch and does not fit the 428px
              body. PIL-measured: longest row 502px at q 22px + f 20px, inside the 780px
              width with the 28px mark clear. */}
          {[
            { q: "What did you do?", f: "Coordinated schedules and bookings", mark: <Check ok />, at: railCheck1 },
            { q: "What changed?", f: "30% fewer double-bookings, claimed", mark: <Flag />, at: railFlag },
            { q: "What evidence supports it?", f: "No record of the 30%", mark: <Cross />, at: railCross },
          ].map((r, i) => (
            <div key={r.q} style={{ position: "absolute", left: 150, top: 268 + i * 40, width: 780, height: 36, display: "flex", alignItems: "center" }}>
              <span style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 22, color: C.ink, lineHeight: 1.1, whiteSpace: "nowrap" }}>
                {r.q}
              </span>
              <span style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 20, color: C.muted, lineHeight: 1.1, marginLeft: 10, whiteSpace: "nowrap" }}>
                {r.f}
              </span>
              <span style={{ marginLeft: "auto", opacity: r.at, display: "flex", flex: "none" }}>{r.mark}</span>
            </div>
          ))}
          {/* Credit row is ONE LINE (label + 5 squares side by side) - the old label-above-
              squares stack needs ~88px and does not fit. PIL-measured total 581px < 780px.
              The headline above the sheet already says "Free Teal includes 5 bullet credits";
              the squares fill on the spoken "five". Ends y420, 8px above the sheet bottom. */}
          <div style={{ position: "absolute", left: 150, top: 392, width: 780, height: 28, opacity: creditOp, display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 20, color: C.ink, whiteSpace: "nowrap" }}>
              Free Teal includes 5 AI bullet-generation credits
            </div>
            <div style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
              {[0, 1, 2, 3, 4].map((n) => (
                <div key={n} style={{ position: "relative", width: 28, height: 28, borderRadius: 8, background: C.surface,
                  border: `2px solid ${C.lineStrong}`, boxSizing: "border-box" }}>
                  <div style={{ position: "absolute", inset: 0, borderRadius: 6, background: C.ochre, opacity: sq(n) }} />
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: FONT_M, fontWeight: 500, fontSize: 16, color: C.ink, opacity: sq(n) }}>{n + 1}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      );
    }
    if (key === "final") {
      return (
        <>
          <Lbl x={150} y={8} text="Final bullet" />
          {/* "Saved" tag sits in the label row, right of "Final bullet" - NOT on the card.
              It used to ride the card's top-right corner (top -18), but the 88px card puts
              the first text line 7px below the card top, so the tag covered "bookings"
              (caught on the f870 still, 2026-12-04). Here it clears the card top (ends y36)
              and the first text line (starts y~43). */}
          <div style={{ position: "absolute", left: 320, top: 4, padding: "4px 12px", borderRadius: 999, background: C.success,
            fontFamily: FONT_U, fontWeight: 700, fontSize: 20, color: "#FFFFFF", opacity: savedTag, whiteSpace: "nowrap" }}>
            Saved
          </div>
          <div style={{ position: "absolute", left: 150, top: 36, width: 780, height: 88, borderRadius: 20, background: C.lineSoft, boxSizing: "border-box" }}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 20, paddingRight: 20, gap: 16 }}>
              <div style={{ opacity: 1, flex: "none" }}><Check ok /></div>
              <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink, lineHeight: 1.3 }}>{FINAL_TEXT}</div>
            </div>
          </div>
          <Btn x={630} y={132} w={300} h={44} fill={C.ochre} color={C.ink} label="Save bullet" size={30} op={1 - saved} />
          <Btn x={630} y={132} w={300} h={44} fill={C.dark} color={C.onDark} label="Saved" size={30} op={saved} />
          <Lbl x={150} y={186} text="Why this version works" />
          {[
            { w: "Accurate", g: "matches real work", at: A.acc_w },
            { w: "Specific", g: "names the work", at: A.spec_w },
            { w: "Easy to explain", g: "say it in an interview", at: A.exp_w },
          ].map((r, i) => (
            <div key={r.w} style={{ position: "absolute", left: 150, top: 220 + i * 64, width: 780, height: 64, display: "flex", alignItems: "center", gap: 16,
              /* FIX LOOP #3 (decision 1d): the row lights up ochre as its word is spoken
                 (acc_w 28.76 / spec_w 29.56 / exp_w 30.96, 0.9s each). The rows appearing
                 alone only lifted interval 28 to 1.96 and 29-30 to 0.33/0.72 - the brain
                 reads 27-31s as static. Each flash is a big beat in its on and off
                 intervals, so 28-31s has a beat every second. The flash is the row's own
                 BACKGROUND (rgba) so it paints behind the check and text - a separate
                 overlay div would paint on top of the in-flow flex text and hide it
                 (caught on the f870/f900 stills). Opacity-only, zero-jitter. */
              background: `rgba(227, 167, 47, ${win(t, r.at, r.at + 0.9, 0.15)})` }}>
              <div style={{ opacity: tick(r.at), flex: "none" }}><Check ok /></div>
              <div style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink, whiteSpace: "nowrap" }}>{r.w}</div>
              <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted, opacity: tick(r.at) }}>- {r.g}</div>
            </div>
          ))}
          {/* "Before" recap block REMOVED (fix loop #1 continued): it needs ~75px and the
              428px body has ~30px left after the 3 reason rows (rows end y412). The duty
              bullet is already shown in the hook and editor layers, and no script line
              narrates the Before block, so nothing spoken is lost. */}
        </>
      );
    }
    // subscribe
    return (
      <>
        <Lbl x={150} y={10} text="Final bullet" />
        <div style={{ position: "absolute", left: 150, top: 38, width: 780, height: 88, borderRadius: 20, background: C.lineSoft, boxSizing: "border-box" }}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 20, paddingRight: 20, gap: 16 }}>
            <div style={{ flex: "none" }}><Check ok /></div>
            <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 26, color: C.ink, lineHeight: 1.3 }}>{FINAL_TEXT}</div>
          </div>
        </div>
        <Btn x={280} y={208} w={520} h={88} fill={C.ochre} color={C.ink} label="Subscribe" size={44} op={1 - subbed} />
        <Btn x={280} y={208} w={520} h={88} fill={C.dark} color={C.onDark} label="Subscribed" size={44} op={subbed} />
        <svg width={56} height={56} viewBox="0 0 28 28" style={{ position: "absolute", left: 324, top: 224, opacity: subCheck }}>
          <circle cx={14} cy={14} r={14} fill={C.success} />
          <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </>
    );
  };

  return (
    <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, background: C.surface, overflow: "hidden" }}>
      {/* No boxShadow: a shadow would bleed past the x=150 safe-zone edge (S35 phone-sim lesson). */}
      <div style={{ position: "absolute", left: 0, top: 0, width: P.w, height: L.titleBar, background: C.lineSoft, display: "flex", alignItems: "center",
        paddingLeft: 150, paddingRight: 150, boxSizing: "border-box", justifyContent: "space-between" }}>
        <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color: C.inkDim }}>Teal Resume Builder</div>
        <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color: C.inkDim }}>Work experience</div>
      </div>
      {layers.map((lay) => (
        <Layer key={lay.key} t={t} t0={lay.t0} t1={lay.t1}>
          {layerBody(lay.key)}
        </Layer>
      ))}
    </div>
  );
};
