import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { BODY_H, L } from "./layout";
import { Anch } from "./timeline";
import { pulse, ramp } from "./anim";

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
const P = L.panel;
const abs = (x: number, y: number) => ({ x: P.x + x, y: P.y + L.titleBar + y });
export const TIPS = {
  select: abs(880, 160),
  improve: abs(905, 242),
  save: abs(905, 196),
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
  const op = ramp(t, t0, 0.2);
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
const JobBlock: React.FC<{ t: number; A: Anch; selected: boolean; stampOp: number }> = ({ t, A, selected, stampOp }) => (
  <>
    <Lbl x={150} y={10} text="Work experience" />
    <div style={{ position: "absolute", left: 150, top: 38, fontFamily: FONT_U, fontWeight: 700, fontSize: 34, color: C.ink, lineHeight: 1.1 }}>
      Administrative Assistant
    </div>
    <div style={{ position: "absolute", left: 150, top: 80, fontFamily: FONT_U, fontWeight: 500, fontSize: 28, color: C.muted, lineHeight: 1.1 }}>
      Northside Community Clinic
    </div>
    <div style={{ position: "absolute", left: 150, top: 120, width: 780, height: 80, borderRadius: 20, boxSizing: "border-box",
      border: selected ? `2px solid ${C.ochre}` : "2px solid transparent" }}>
      <div style={{ position: "absolute", left: 0, top: 0, fontFamily: FONT_U, fontWeight: 500, fontSize: 28, color: C.ink, lineHeight: 1.3 }}>
        <span style={{ color: C.muted }}>•&nbsp;&nbsp;</span>{DUTY_LINES[0]}
      </div>
      <div style={{ position: "absolute", left: 0, top: 38, fontFamily: FONT_U, fontWeight: 500, fontSize: 28, color: C.ink, lineHeight: 1.3 }}>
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
const SugCard: React.FC<{ t: number; landAt: number; n: string; children: React.ReactNode; mark?: React.ReactNode; h?: number }> = ({ t, landAt, n, children, mark, h = 88 }) => {
  const landed = ramp(t, landAt, 0.2);
  const flash = ramp(t, landAt, 0.1) * (1 - ramp(t, landAt + 0.2, 0.6));
  return (
    <div style={{ position: "absolute", left: 150, width: 780, height: h }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 20, border: `2px dashed ${C.lineStrong}`, boxSizing: "border-box", opacity: (1 - landed) * 0.5 }} />
      <div style={{ position: "absolute", inset: 0, opacity: landed }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: C.ochre, opacity: flash * 0.4 }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: 20, background: C.lineSoft, boxSizing: "border-box" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 20, paddingRight: 20, gap: 16 }}>
          <div style={{ fontFamily: FONT_M, fontWeight: 500, fontSize: 28, color: C.muted, flex: "none" }}>{n}</div>
          <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 26, color: C.ink, lineHeight: 1.3 }}>{children}</div>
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
  const improveOp = generating ? pulse(t) * 0.4 + 0.6 : 1;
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
          <Btn x={630} y={216} w={300} h={52} fill={improveFill} color={C.ink} label="Improve with AI" size={30} op={improveOp} />
          <div style={{ position: "absolute", left: 150, top: 284, fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.muted }}>
            3 AI options · 5 free credits
          </div>
        </>
      );
    }
    if (key === "editor") {
      return (
        <>
          <JobBlock t={t} A={A} selected={t >= A.select_click} stampOp={1} />
          <Btn x={630} y={216} w={300} h={52} fill={improveFill} color={C.ink} label={improveLabel} size={30} mono={generating} op={improveOp} />
          <Lbl x={150} y={284} text="AI suggestions" />
          {SUGGESTIONS.map((s, i) => (
            <div key={s.n} style={{ position: "absolute", left: 0, top: 312 + i * 100, width: "100%", height: 88 }}>
              <SugCard t={t} landAt={land[i]} n={s.n} h={88}>{s.text}</SugCard>
            </div>
          ))}
        </>
      );
    }
    if (key === "audit") {
      return (
        <>
          <Lbl x={150} y={10} text="AI suggestions" />
          <div style={{ position: "absolute", left: 0, top: 38, width: "100%", height: 80 }}>
            <SugCard t={t} landAt={A.audit_start - 0.1} n="1" h={80} mark={<div style={{ opacity: tick(A.audit_start + 0.5) }}><Check ok={false} /></div>}>
              {SUGGESTIONS[0].text}
            </SugCard>
          </div>
          <div style={{ position: "absolute", left: 0, top: 128, width: "100%", height: 80 }}>
            <SugCard t={t} landAt={A.audit_start - 0.1} n="2" h={80}>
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
          <div style={{ position: "absolute", left: 0, top: 218, width: "100%", height: 80 }}>
            <SugCard t={t} landAt={A.audit_start - 0.1} n="3" h={80} mark={<div style={{ opacity: tick(A.audit_start + 0.5) }}><Check ok={false} /></div>}>
              {SUGGESTIONS[2].text}
            </SugCard>
          </div>
          <Lbl x={150} y={314} text="Evidence check - option 2" />
          {[
            { q: "What did you do?", f: "Coordinated schedules and bookings", mark: <Check ok />, at: railCheck1 },
            { q: "What changed?", f: "30% fewer double-bookings, claimed", mark: <Flag />, at: railFlag },
            { q: "What evidence supports it?", f: "No record of the 30%", mark: <Cross />, at: railCross },
          ].map((r, i) => (
            <div key={r.q} style={{ position: "absolute", left: 150, top: 342 + i * 66, width: 780, height: 56 }}>
              <div style={{ position: "absolute", left: 0, top: 0, fontFamily: FONT_U, fontWeight: 600, fontSize: 26, color: C.ink, lineHeight: 1.1 }}>
                {r.q}
              </div>
              <div style={{ position: "absolute", left: 0, top: 30, fontFamily: FONT_U, fontWeight: 500, fontSize: 22, color: C.muted, lineHeight: 1.1 }}>
                {r.f}
              </div>
              <div style={{ position: "absolute", right: 0, top: 8, opacity: r.at }}>{r.mark}</div>
            </div>
          ))}
          <div style={{ position: "absolute", left: 150, top: 546, width: 780, opacity: creditOp }}>
            <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 26, color: C.ink }}>
              Free Teal includes 5 AI bullet-generation credits
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 14 }}>
              {[0, 1, 2, 3, 4].map((n) => (
                <div key={n} style={{ position: "relative", width: 48, height: 48, borderRadius: 12, background: C.surface,
                  border: `2px solid ${C.lineStrong}`, boxSizing: "border-box" }}>
                  <div style={{ position: "absolute", inset: 0, borderRadius: 10, background: C.ochre, opacity: sq(n) }} />
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: FONT_M, fontWeight: 500, fontSize: 24, color: C.ink, opacity: sq(n) }}>{n + 1}</div>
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
          <Lbl x={150} y={10} text="Final bullet" />
          <div style={{ position: "absolute", left: 150, top: 38, width: 780, height: 116, borderRadius: 20, background: C.lineSoft, boxSizing: "border-box" }}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 20, paddingRight: 20, gap: 16 }}>
              <div style={{ opacity: 1, flex: "none" }}><Check ok /></div>
              <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 600, fontSize: 28, color: C.ink, lineHeight: 1.3 }}>{FINAL_TEXT}</div>
            </div>
            <div style={{ position: "absolute", right: 16, top: -18, padding: "6px 16px", borderRadius: 999, background: C.success,
              fontFamily: FONT_U, fontWeight: 700, fontSize: 24, color: "#FFFFFF", opacity: savedTag }}>
              Saved
            </div>
          </div>
          <Btn x={630} y={170} w={300} h={52} fill={C.ochre} color={C.ink} label="Save bullet" size={30} op={1 - saved} />
          <Btn x={630} y={170} w={300} h={52} fill={C.dark} color={C.onDark} label="Saved" size={30} op={saved} />
          <Lbl x={150} y={248} text="Why this version works" />
          {[
            { w: "Accurate", g: "matches real work", at: A.acc_w },
            { w: "Specific", g: "names the work", at: A.spec_w },
            { w: "Easy to explain", g: "say it in an interview", at: A.exp_w },
          ].map((r, i) => (
            <div key={r.w} style={{ position: "absolute", left: 150, top: 276 + i * 76, width: 780, height: 64, display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ opacity: tick(r.at), flex: "none" }}><Check ok /></div>
              <div style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: 32, color: C.ink, whiteSpace: "nowrap" }}>{r.w}</div>
              <div style={{ fontFamily: FONT_U, fontWeight: 500, fontSize: 24, color: C.muted, opacity: tick(r.at) }}>- {r.g}</div>
            </div>
          ))}
          <Lbl x={150} y={516} text="Before" size={22} />
          <div style={{ position: "absolute", left: 150, top: 544, width: 780, fontFamily: FONT_U, fontWeight: 500, fontSize: 24,
            color: C.muted, lineHeight: 1.3, textDecoration: "line-through", textDecorationColor: C.danger }}>
            Responsible for managing office schedules and handling administrative tasks.
          </div>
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
