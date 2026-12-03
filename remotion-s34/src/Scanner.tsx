import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { BODY_H, L } from "./layout";
import { Anch } from "./timeline";
import { countTo, pulse, ramp, win } from "./anim";

// The Jobscan scanner mock. It shows PROCESS: upload -> job description fills -> scan counts up ->
// findings arrive -> rebuilt CV -> rescan counts 42 -> 76.
// Numbers and findings are the REAL scans measured 2026-12-03 (brief):
//   baseline  Match Rate 42%, Formatting 50%; FAIL tables / header / footer / bold styling; PASS columns, images
//   rescan    Match Rate 76%, Formatting 86.67%; remaining: bold styling + paragraphs longer than 40 words
// ASSUMPTION A1: exact Jobscan UI labels/layout are a faithful MOCK, not a capture. Only the wording that
//   appears in the brief is used ("No columns detected", "No images", "One or more tables", "40 words").
// Panel body coordinates are relative to the panel body (below the 52px title bar).
const P = L.panel;
const abs = (x: number, y: number) => ({ x: P.x + x, y: P.y + L.titleBar + y });
export const UP = { x: 69, y: 95, w: 250, h: 64 };
export const SB = { x: 240, y: 230, w: 300, h: 80 };
export const RB = { x: 546, y: 0, w: 210, h: 44 };
export const SUB = { x: 130, y: 150, w: 520, h: 88 };
export const TIPS = {
  upload: abs(UP.x + UP.w - 8, UP.y + UP.h / 2),
  jd: abs(396 + 360 - 24, 127),
  scan: abs(SB.x + SB.w - 8, SB.y + SB.h / 2),
  rescan: abs(RB.x + RB.w - 8, RB.y + RB.h / 2),
  sub: abs(SUB.x + SUB.w - 12, SUB.y + SUB.h / 2),
};

type RowDef = { k: string; label: string; note?: string; fail: boolean };
const BASE_ROWS: RowDef[] = [
  { k: "cols", label: "Columns", note: "No columns detected", fail: false },
  { k: "tables", label: "Tables", note: "One or more tables", fail: true },
  { k: "header", label: "Header", fail: true },
  { k: "footer", label: "Footer", fail: true },
  { k: "images", label: "Images", note: "No images", fail: false },
  { k: "bold", label: "Bold styling", fail: true },
];
const FIX_ROWS: RowDef[] = [
  { k: "cols", label: "Columns", note: "No columns detected", fail: false },
  { k: "images", label: "Images", note: "No images", fail: false },
  { k: "bold", label: "Bold styling", fail: true },
  { k: "para", label: "Paragraphs", note: "Longer than 40 words", fail: true },
];

const Mark: React.FC<{ ok: boolean }> = ({ ok }) => (
  <svg width={28} height={28} viewBox="0 0 28 28" style={{ flex: "none" }}>
    <circle cx={14} cy={14} r={14} fill={ok ? C.success : C.dangerText} />
    {ok ? (
      <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M9 9 L19 19 M19 9 L9 19" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" />
    )}
  </svg>
);

const Layer: React.FC<{ t: number; t0: number; t1: number; instant?: boolean; children: React.ReactNode }> = ({ t, t0, t1, instant, children }) => {
  if (t < t0 || t > t1 + 0.2) return null;
  const op = instant ? 1 : ramp(t, t0, 0.2);
  return <div style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, background: C.surface, opacity: op }}>{children}</div>;
};

const Lbl: React.FC<{ x: number; y: number; text: string; color?: string }> = ({ x, y, text, color = C.muted }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color, lineHeight: 1.1 }}>{text}</div>
);
const Num: React.FC<{ x: number; y: number; text: string; color?: string; size?: number }> = ({ x, y, text, color = C.ink, size = 64 }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_M, fontWeight: 500, fontSize: size, color, lineHeight: 1.05 }}>{text}</div>
);

type ResProps = {
  t: number; rows: RowDef[]; at: number[];
  match: [number, number, number, number]; fmt: [number, number, number, number]; fmtDp: number;
  hl?: Record<string, number>; delta?: { t: number; text: string }; rescanBtn?: boolean;
};
const Results: React.FC<ResProps> = ({ t, rows, at, match, fmt, fmtDp, hl, delta, rescanBtn }) => {
  const m = countTo(t, match[2], match[3], match[0], match[1]);
  const f = countTo(t, fmt[2], fmt[3], fmt[0], fmt[1]);
  return (
    <>
      <Lbl x={24} y={4} text="Match Rate" />
      <Num x={24} y={46} text={`${Math.round(m)}%`} />
      {delta ? (
        <div style={{ position: "absolute", left: 0, top: 0, opacity: ramp(t, delta.t, 0.25) }}>
          <Num x={154} y={64} text={delta.text} color={C.success} size={32} />
        </div>
      ) : null}
      <Lbl x={380} y={4} text="Formatting" />
      <Num x={380} y={46} text={`${f.toFixed(fmtDp)}%`} />
      {rescanBtn ? (
        <div style={{ position: "absolute", left: RB.x, top: RB.y, width: RB.w, height: RB.h, borderRadius: 20, background: C.surface,
          border: `2px solid ${C.lineStrong}`, boxSizing: "border-box", display: "flex", alignItems: "center", paddingLeft: 24,
          fontFamily: FONT_U, fontWeight: 700, fontSize: 30, color: C.ink }}>
          Scan again
        </div>
      ) : null}
      {rows.map((r, i) => {
        const h = hl?.[r.k] ?? 0;
        return (
          <div key={r.k} style={{ position: "absolute", left: 16, top: 112 + i * 44, width: 748, height: 44, opacity: ramp(t, at[i], 0.2) }}>
            <div style={{ position: "absolute", inset: 0, borderRadius: 12, background: C.lineSoft, border: `3px solid ${C.ink}`, boxSizing: "border-box", opacity: h }} />
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 10, paddingRight: 14 }}>
              <Mark ok={!r.fail} />
              <div style={{ width: 200, marginLeft: 14, fontFamily: FONT_U, fontWeight: 600, fontSize: 32, color: C.ink, whiteSpace: "nowrap" }}>{r.label}</div>
              <div style={{ flex: 1, fontFamily: FONT_U, fontWeight: 400, fontSize: 30, color: C.muted, whiteSpace: "nowrap" }}>{r.note ?? ""}</div>
              <div style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 32, color: r.fail ? C.dangerText : C.success, opacity: r.fail ? pulse(t) : 1 }}>
                {r.fail ? "Fail" : "Pass"}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
};

const Btn: React.FC<{ x: number; y: number; w: number; h: number; fill: string; color: string; label: string; size: number; weight?: number; mono?: boolean; op?: number }> = (p) => (
  <div style={{ position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, borderRadius: 28, background: p.fill, opacity: p.op ?? 1,
    display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "pre", fontFamily: p.mono ? FONT_M : FONT_U, fontWeight: p.weight ?? 700, fontSize: p.size, color: p.color }}>
    {p.label}
  </div>
);

export const Scanner: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const scanMid = A.scan_click + Math.min(0.85, (A.scan_end - A.scan_click) * 0.6);
  // Layer A: the alert teaser during the hook (baseline findings land on the hook words)
  const rowsA = [0.6, A.row_tables, A.row_header, A.row_footer, Math.max(A.row_footer + 0.3, A.hook_end - 0.9), Math.max(A.row_footer + 0.6, A.hook_end - 0.5)];
  // Layer B: baseline results produced by the live scan
  const rowsB = BASE_ROWS.map((_, i) => scanMid + 0.07 * i);
  const hlB: Record<string, number> = {
    cols: win(t, A.w_columns, A.w_tables) * pulse(t),
    tables: win(t, A.w_tables, A.w_headers) * pulse(t),   // holds through "text boxes": Jobscan showed no text-box finding
    header: win(t, A.w_headers, A.w_footers) * pulse(t),
    footer: win(t, A.w_footers, A.w_graphics) * pulse(t),
    images: win(t, A.w_graphics, A.graphics_end + 0.4) * pulse(t),
  };
  const rowsR = FIX_ROWS.map((_, i) => A.rescan_click + 0.5 + 0.12 * i);
  // JD typing: three lines revealed in place, no keyboard sound
  const jdT0 = A.jd_click + 0.1;
  const jdT1 = Math.max(jdT0 + 0.3, Math.min(A.jd_done + 0.3, A.scan_click - 0.1));
  const jdLine = (i: number) => ramp(t, jdT0 + ((jdT1 - jdT0) * i) / 3, (jdT1 - jdT0) / 3);
  const scanPct = Math.round(countTo(t, A.scan_click + 0.1, scanMid - 0.05, 0, 100));
  const fileIn = ramp(t, A.upload_click + 0.2, 0.2);
  const jdBox = ramp(t, A.jd_click, 0.2);
  const scanning = t >= A.scan_click + 0.05;
  const subClicked = ramp(t, A.sub_click, 0.18);
  const sq = (n: number) => ramp(t, A.plan_five + ((A.plan_end - A.plan_five) * n) / 5, 0.15);
  const tick = (t0: number) => ramp(t, t0, 0.15);

  return (
    <div style={{ position: "absolute", left: P.x, top: P.y, width: P.w, height: P.h, background: C.surface, borderRadius: 28,
      border: "1px solid rgba(30,42,38,0.12)", boxShadow: "0 12px 12px rgba(30,42,38,0.10)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: P.w, height: L.titleBar, background: C.lineSoft, display: "flex", alignItems: "center",
        paddingLeft: 24, fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color: C.inkDim }}>
        Jobscan resume scan
      </div>
      <div style={{ position: "absolute", left: 0, top: L.titleBar, width: P.w, height: BODY_H }}>
        {/* A: alert teaser (instant: frame 0 already carries the proof) */}
        <Layer t={t} t0={0} t1={A.upload_w} instant>
          {/* count-up spans the whole hook (motion gate: no dead second; numbers climb 0->42/50 while the findings land, landing at hook_end) */}
          <Results t={t} rows={BASE_ROWS} at={rowsA} match={[0, 42, 0, A.hook_end]} fmt={[0, 50, 0, A.hook_end]} fmtDp={0} />
        </Layer>
        {/* uploader: upload -> job description -> scan */}
        <Layer t={t} t0={A.upload_w} t1={scanMid}>
          <Lbl x={24} y={10} text="Resume" />
          <div style={{ position: "absolute", left: 24, top: 52, width: 340, height: 150, borderRadius: 20, background: C.bg, border: `2px dashed ${C.lineStrong}`, boxSizing: "border-box" }} />
          <Btn x={UP.x} y={UP.y} w={UP.w} h={UP.h} fill={C.ochre} color={C.ink} label="Upload resume" size={32} weight={600} op={1 - fileIn} />
          <div style={{ position: "absolute", left: UP.x, top: UP.y, width: UP.w, height: UP.h, borderRadius: 20, background: C.surface, border: `2px solid ${C.success}`,
            boxSizing: "border-box", display: "flex", alignItems: "center", paddingLeft: 20, fontFamily: FONT_M, fontWeight: 500, fontSize: 24, color: C.ink, opacity: fileIn }}>
            Morgan_CV.docx
          </div>
          <Lbl x={396} y={10} text="Job description" />
          <div style={{ position: "absolute", left: 396, top: 52, width: 360, height: 150, borderRadius: 20, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box", opacity: 0.6 + 0.4 * jdBox }} />
          {["Managing calendars", "Scheduling meetings", "Expense reconciliation"].map((ln, i) => (
            <div key={ln} style={{ position: "absolute", left: 416, top: 70 + i * 44, height: 40, overflow: "hidden", width: 330 * jdLine(i),
              fontFamily: FONT_U, fontWeight: 500, fontSize: 30, color: C.ink, whiteSpace: "nowrap", lineHeight: "40px" }}>
              {ln}
            </div>
          ))}
          <Btn x={SB.x} y={SB.y} w={SB.w} h={SB.h} fill={C.ochre} color={C.ink} size={36} mono={scanning} weight={scanning ? 500 : 700}
            label={scanning ? `Scanning ${String(scanPct).padStart(3, " ")}%` : "Scan resume"} />
        </Layer>
        {/* B: results of the live scan (baseline) */}
        <Layer t={t} t0={scanMid} t1={A.rescan_click + 0.15}>
          <Results t={t} rows={BASE_ROWS} at={rowsB} match={[0, 42, scanMid, scanMid + 0.6]} fmt={[0, 50, scanMid, scanMid + 0.6]} fmtDp={0} hl={hlB} rescanBtn />
        </Layer>
        {/* R: rescan of the rebuilt single-column CV (42 -> 76, 50 -> 86.67) */}
        <Layer t={t} t0={A.rescan_click + 0.15} t1={A.m_upload - 0.25}>
          <Results t={t} rows={FIX_ROWS} at={rowsR} match={[42, 76, A.rescan_click + 0.3, A.m_upload - 0.5]} fmt={[50, 86.67, A.rescan_click + 0.3, A.m_upload - 0.5]} fmtDp={2}
            delta={{ t: A.m_upload - 0.9, text: "+34 points" }} />
        </Layer>
        {/* recap: the three moves */}
        <Layer t={t} t0={A.m_upload - 0.25} t1={A.plan_start}>
          {[{ n: "1", l: "Upload", t0: A.m_upload }, { n: "2", l: "Inspect", t0: A.m_inspect }, { n: "3", l: "Rebuild", t0: A.m_rebuild }].map((m, i) => (
            <div key={m.n} style={{ position: "absolute", left: 120, top: 30 + i * 110, width: 540, height: 90, opacity: tick(m.t0 - 0.05) }}>
              <div style={{ position: "absolute", left: 0, top: 0, fontFamily: FONT_M, fontWeight: 500, fontSize: 64, color: C.inkDim, lineHeight: "90px" }}>{m.n}</div>
              <div style={{ position: "absolute", left: 90, top: 0, fontFamily: FONT_U, fontWeight: 700, fontSize: 72, color: C.ink, lineHeight: "90px" }}>{m.l}</div>
              <svg width={56} height={56} viewBox="0 0 28 28" style={{ position: "absolute", left: 440, top: 17, opacity: tick(m.t0 + 0.15) }}>
                <circle cx={14} cy={14} r={14} fill={C.success} />
                <path d="M7 14.5 L12 19.5 L21 9" stroke="#FFFFFF" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          ))}
        </Layer>
        {/* free plan: five scans per month (verified fact: app.jobscan.co/plan) */}
        <Layer t={t} t0={A.plan_start} t1={A.clean_start}>
          <div style={{ position: "absolute", left: 0, top: 70, width: P.w, display: "flex", justifyContent: "center", gap: 28 }}>
            {[0, 1, 2, 3, 4].map((n) => (
              // squares stagger in one by one (opacity only, no scale pop per anim.ts ZERO JITTER) so interval 28->29 has motion; fills stay synced to plan_five ("five")
              <div key={n} style={{ position: "relative", width: 112, height: 112, borderRadius: 20, background: C.bg, border: `2px solid ${C.lineStrong}`, boxSizing: "border-box", opacity: ramp(t, A.plan_start + n * 0.25, 0.2) }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: 18, background: C.ochre, opacity: sq(n) }} />
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_M, fontWeight: 500, fontSize: 48, color: C.ink }}>{n + 1}</div>
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 0, top: 230, width: P.w, textAlign: "center", fontFamily: FONT_U, fontWeight: 500, fontSize: 44, color: C.inkDim, opacity: pulse(t) }}>
            resume scans per month
          </div>
        </Layer>
        {/* before / after + the honest caveat (verified fact: Match Rate is a Jobscan visualization) */}
        <Layer t={t} t0={A.clean_start} t1={A.sub_w}>
          <Lbl x={24} y={4} text="Match Rate" />
          <Num x={24} y={46} text="42%" color={C.muted} />
          <Num x={190} y={52} text="to" color={C.muted} size={40} />
          <Num x={260} y={46} text="76%" color={C.success} />
          <Lbl x={430} y={4} text="Formatting" />
          <Num x={430} y={46} text="50%" color={C.muted} />
          <Num x={560} y={52} text="to" color={C.muted} size={40} />
          <Num x={630} y={46} text="86.67%" color={C.success} size={52} />
          <div style={{ position: "absolute", left: 24, top: 170, width: 732, fontFamily: FONT_U, fontWeight: 600, fontSize: 40, lineHeight: 1.25, color: C.ink, opacity: ramp(t, A.not_promise, 0.2) }}>
            Match Rate is a Jobscan visualization, not an employer ATS score.
          </div>
        </Layer>
        {/* subscribe: click flips the button colour */}
        <Layer t={t} t0={A.sub_w} t1={A.next_start}>
          <Btn x={SUB.x} y={SUB.y} w={SUB.w} h={SUB.h} fill={C.ochre} color={C.ink} label="Subscribe" size={44} op={1 - subClicked} />
          <Btn x={SUB.x} y={SUB.y} w={SUB.w} h={SUB.h} fill={C.dark} color={C.onDark} label="Subscribed" size={44} op={subClicked} />
        </Layer>
      </div>
    </div>
  );
};
