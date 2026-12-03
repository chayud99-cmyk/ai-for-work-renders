import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { pulse, ramp, win } from "./anim";

// Bottom half. LEFT: the CV document (2-column built with a table + header + footer, then rebuilt as
// one column). RIGHT: "Reading order" parse view.
// ILLUSTRATIVE (documentation only, never an on-screen stamp): the persona "Alex Morgan" and her roles
// are fictional. The reading-order list is a diagram of row-by-row table reading, NOT a Jobscan
// finding and NOT a measured ATS parse. All Jobscan findings/numbers elsewhere are the real 2026-12-03 scans.
// Parse rows use ONLY items from the real demo CV (Alex Morgan, scanned 2026-12-03): name, skills, work
// (Riverside Medical Clinic, Greenfield Community Center). BASE = v1 wording (Typing 65 wpm, Answering
// phones); FIXED = v2 wording: Scheduling is v2's 'scheduling meetings' skill; v2 has no typing duty,
// so Typing is not carried into the rebuilt list. Phones = v2's 'telephone calls' duty, same work reworded.

const S = L.sheet;
const Bar: React.FC<{ x: number; y: number; w: number }> = ({ x, y, w }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: 14, borderRadius: 7, background: C.lineStrong }} />
);
const Head: React.FC<{ x: number; y: number; text: string }> = ({ x, y, text }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: FONT_U, fontWeight: 700, fontSize: 30, color: C.ink, lineHeight: 1.1 }}>{text}</div>
);
const Outline: React.FC<{ x: number; y: number; w: number; h: number; op: number }> = ({ x, y, w, h, op }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, border: `3px solid ${C.ink}`, borderRadius: 10,
    background: "rgba(227,167,47,0.28)", opacity: op, boxSizing: "border-box" }} />
);

type PRow = { n: string; tag: "H" | "S" | "W" };
const BASE: PRow[] = [
  { n: "Name", tag: "H" }, { n: "Skills", tag: "S" }, { n: "Work", tag: "W" }, { n: "Excel", tag: "S" },
  { n: "Riverside Clinic", tag: "W" }, { n: "Filing", tag: "S" }, { n: "Greenfield Center", tag: "W" },
  { n: "Phones", tag: "S" }, { n: "Typing", tag: "S" },
];
const FIXED: PRow[] = [
  { n: "Name", tag: "H" }, { n: "Skills", tag: "S" }, { n: "Excel", tag: "S" }, { n: "Filing", tag: "S" },
  { n: "Phones", tag: "S" }, { n: "Scheduling", tag: "S" }, { n: "Work", tag: "W" },
  { n: "Riverside Clinic", tag: "W" }, { n: "Greenfield Center", tag: "W" },
];

const ParseList: React.FC<{ rows: PRow[]; op: number; t: number; at0: number; tint: number }> = ({ rows, op, t, at0, tint }) => (
  <div style={{ position: "absolute", left: 0, top: 50, width: L.parse.w, opacity: op }}>
    {rows.map((r, i) => (
      <div key={r.n} style={{ position: "absolute", left: 0, top: i * 40, width: L.parse.w, height: 38, display: "flex", alignItems: "center",
        opacity: ramp(t, at0 + i * 0.08, 0.2) }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 10, background: C.ochre, opacity: r.tag === "S" ? 0.45 * tint : 0 }} />
        <div style={{ width: 52, textAlign: "right", paddingRight: 14, fontFamily: FONT_M, fontWeight: 500, fontSize: 32, color: C.inkDim, position: "relative" }}>{i + 1}</div>
        <div style={{ fontFamily: FONT_U, fontWeight: 600, fontSize: 32, color: C.ink, position: "relative" }}>{r.n}</div>
      </div>
    ))}
  </div>
);

export const CvView: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const single = ramp(t, A.rebuild_morph, 0.6);        // clip reveal top to bottom, in place
  const baseOp = 1 - ramp(t, A.rebuild_morph + 0.5, 0.15);
  const pv = pulse(t);
  const hlCols = win(t, A.w_columns, A.w_tables) * pv;
  const hlTable = win(t, A.w_tables, A.w_headers) * pv; // holds through "text boxes": no invented finding
  const hlHead = win(t, A.w_headers, A.w_footers) * pv;
  const hlFoot = win(t, A.w_footers, A.w_graphics) * pv;
  const tintBase = win(t, A.skills_hl, A.rebuild_morph + 0.5);
  const tintFix = ramp(t, A.rebuild_morph + 0.6, 0.3);
  const swap = ramp(t, A.rebuild_morph + 0.4, 0.3);
  return (
    <>
      {/* CV document */}
      <div style={{ position: "absolute", left: S.x, top: S.y, width: S.w, height: S.h, background: C.surface, borderRadius: 28,
        border: "1px solid rgba(30,42,38,0.12)", boxShadow: "0 12px 12px rgba(30,42,38,0.10)", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, opacity: baseOp }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: S.w, height: 60, background: C.lineSoft }} />
          <Head x={16} y={14} text="Alex Morgan" />
          <div style={{ position: "absolute", left: 168, top: 60, width: 2, height: 306, background: C.lineSoft }} />
          <Head x={16} y={76} text="Skills" />
          <Head x={186} y={76} text="Work" />
          <Bar x={16} y={130} w={120} /><Bar x={16} y={168} w={100} /><Bar x={16} y={206} w={110} />
          <Bar x={186} y={130} w={130} /><Bar x={186} y={168} w={110} /><Bar x={186} y={206} w={120} />
          <Bar x={16} y={262} w={110} /><Bar x={186} y={262} w={120} />
          <div style={{ position: "absolute", left: 0, top: 366, width: S.w, height: 44, background: C.lineSoft }} />
          <Bar x={100} y={381} w={140} />
          <Outline x={0} y={60} w={S.w} h={306} op={hlTable} />
          <Outline x={0} y={0} w={S.w} h={60} op={hlHead} />
          <Outline x={0} y={366} w={S.w} h={44} op={hlFoot} />
          <div style={{ position: "absolute", left: 166, top: 60, width: 6, height: 306, background: C.ochre, opacity: hlCols }} />
        </div>
        <div style={{ position: "absolute", inset: 0, background: C.surface, opacity: single > 0 ? 1 : 0,
          clipPath: `inset(0 0 ${(1 - single) * 100}% 0)` }}>
          <Head x={24} y={22} text="Alex Morgan" />
          <Head x={24} y={80} text="Skills" />
          <Bar x={24} y={126} w={200} /><Bar x={24} y={158} w={170} /><Bar x={24} y={190} w={190} />
          <Head x={24} y={236} text="Work" />
          <Bar x={24} y={282} w={270} /><Bar x={24} y={314} w={230} /><Bar x={24} y={346} w={250} />
        </div>
      </div>
      {/* parse order */}
      <div style={{ position: "absolute", left: L.parse.x, top: L.parse.y, width: L.parse.w, height: L.parse.h }}>
        <div style={{ position: "absolute", left: 0, top: 0, fontFamily: FONT_U, fontWeight: 500, fontSize: 32, color: C.muted, opacity: pulse(t) }}>Reading order</div>
        <ParseList rows={BASE} op={1 - swap} t={t} at0={0.5} tint={tintBase} />
        <ParseList rows={FIXED} op={swap} t={t} at0={A.rebuild_morph + 0.4} tint={tintFix} />
      </div>
    </>
  );
};
