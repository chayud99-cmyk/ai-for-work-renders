import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { breathe, pulse, ramp } from "./anim";

type Hd = { t0: number; t1: number; lines: string[]; size: number; sub?: string };

// Every headline matches what the voice says at that second (narration = subtitle = picture).
// Ground is dark-surface #2B3631, so headlines are cream onDark (never ink on the dark ground).
// Left-aligned, x=96, width 1160 (the chapter tag owns the right 528px).
// The headline IS the long-form beat clock: it changes at every BEATS anchor (<= 12s apart),
// so no stretch of the video runs without a big visual change.
export const Headlines: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const list: Hd[] = [
    // Frame 0 = the conflict with named proof (real measured Jobscan numbers, 2026-12-03)
    { t0: 0, t1: A.runs_w, lines: ["6 keyword fixes", "moving your Match Rate"], size: 76, sub: "Match Rate 42% · Formatting 50%" },
    { t0: A.runs_w, t1: A.viz_w, lines: ["Two measured runs", "42% to 76%"], size: 72, sub: "Formatting 50% to 86.67%" },
    { t0: A.viz_w, t1: A.ch1_start, lines: ["A Jobscan view,", "not an ATS score"], size: 72 },
    { t0: A.ch1_start, t1: A.vac_w, lines: ["Freeze the vacancy", "first"], size: 72 },
    { t0: A.vac_w, t1: A.stash_w, lines: ["Begin with a vacancy", "you would chase"], size: 68 },
    { t0: A.stash_w, t1: A.cv_w, lines: ["Stash the full text,", "never trim the advert"], size: 64 },
    { t0: A.cv_w, t1: A.persona_w, lines: ["Pick the CV", "you would send today"], size: 68 },
    { t0: A.persona_w, t1: A.strip_w, lines: ["Fictional persona,", "disclosed on screen"], size: 68 },
    { t0: A.strip_w, t1: A.stable_w, lines: ["Strip contact details", "from the footage"], size: 64 },
    { t0: A.stable_w, t1: A.baseline_w, lines: ["One paper, one posting,", "a stable pair"], size: 64 },
    { t0: A.baseline_w, t1: A.swapped_w, lines: ["The opening readout", "is the baseline"], size: 68 },
    { t0: A.swapped_w, t1: A.ch2_start, lines: ["Only the CV changes", "in the second run"], size: 68 },
    { t0: A.ch2_start, t1: A.upload_w, lines: ["Run the opening", "scan"], size: 72 },
    { t0: A.upload_w, t1: A.run_w, lines: ["Load the CV,", "paste the vacancy"], size: 68 },
    { t0: A.run_w, t1: A.base_w, lines: ["Run the comparison"], size: 72 },
    { t0: A.base_w, t1: A.plan_w, lines: ["The baseline:", "four readings"], size: 72 },
    { t0: A.plan_w, t1: A.plan_end, lines: ["Five scans a month", "spend them deliberately"], size: 68 },
    { t0: A.plan_end, t1: A.plug_w, lines: ["Five ATS and recruiter", "findings"], size: 68 },
    { t0: A.plug_w, t1: A.verbatim_w, lines: ["Never plug a hole", "you cannot show"], size: 68 },
    { t0: A.verbatim_w, t1: A.payoff_w, lines: ["Copy the phrase", "verbatim"], size: 68 },
    { t0: A.payoff_w, t1: A.inventory_w, lines: ["The payoff is the inventory", "of divergences"], size: 60 },
    { t0: A.inventory_w, t1: A.ch3_start, lines: ["Somewhere precise", "to investigate"], size: 68 },
    { t0: A.ch3_start, t1: A.bucket1_w, lines: ["Sort genuine gaps", "from mirages"], size: 72 },
    { t0: A.bucket1_w, t1: A.bucket2_w, lines: ["Phrased differently:", "a wording tweak"], size: 64 },
    { t0: A.bucket2_w, t1: A.bucket3_w, lines: ["Narrow setting:", "precise phrasing"], size: 64 },
    { t0: A.bucket3_w, t1: A.check_w, lines: ["Never held:", "stays out"], size: 64 },
    { t0: A.check_w, t1: A.trade_w, lines: ["Adopt the sharper term", "anchor it to proof"], size: 64 },
    { t0: A.trade_w, t1: A.check_end, lines: ["A trade term,", "everyday phrasing"], size: 64 },
    { t0: A.check_end, t1: A.ch4_start, lines: ["Leave the gap", "visible"], size: 68 },
    { t0: A.ch4_start, t1: A.profile_w, lines: ["Rewrite proof,", "not past"], size: 72 },
    { t0: A.profile_w, t1: A.skills_w, lines: ["Swap sweeping claims", "for a tight sketch"], size: 64 },
    { t0: A.skills_w, t1: A.exp_w, lines: ["Comb the skills zone", "keep what you can defend"], size: 64 },
    { t0: A.exp_w, t1: A.cite_w, lines: ["Sift experience entries", "make the work intelligible"], size: 64 },
    { t0: A.cite_w, t1: A.precise_w, lines: ["Cite a measured outcome", "only with evidence"], size: 64 },
    { t0: A.precise_w, t1: A.borrow_w, lines: ["A precise portrayal", "beats a fake percentage"], size: 64 },
    { t0: A.borrow_w, t1: A.save_w, lines: ["Borrow the phrasing", "never hide keywords"], size: 64 },
    { t0: A.save_w, t1: A.ch5_start, lines: ["Store the edited copy", "apart from the original"], size: 64 },
    { t0: A.ch5_start, t1: A.rescan_click, lines: ["Rescan the revised CV", "same vacancy frozen"], size: 64 },
    { t0: A.rescan_click, t1: A.rescan_end, lines: ["Run the scan again", "vacancy untouched"], size: 64 },
    { t0: A.rescan_end, t1: A.side_w, lines: ["Fresh Match Rate:", "76% · 86.67%"], size: 72 },
    { t0: A.side_w, t1: A.viz2_w, lines: ["Lay the two readouts", "side by side"], size: 68 },
    { t0: A.viz2_w, t1: A.small_w, lines: ["Still a Jobscan view,", "not an ATS score"], size: 68 },
    { t0: A.small_w, t1: A.perhaps_w, lines: ["A small shift", "teaches plenty"], size: 68 },
    { t0: A.perhaps_w, t1: A.weigh_w, lines: ["The paper already carried", "nearly all the wording"], size: 60 },
    { t0: A.weigh_w, t1: A.lower_w, lines: ["Weigh the readout", "and the CV together"], size: 64 },
    { t0: A.lower_w, t1: A.restore_w, lines: ["When the reading lands lower", "inspect what vanished"], size: 60 },
    { t0: A.restore_w, t1: A.ch6_start, lines: ["Restore faithful phrasing", "when an edit weakened it"], size: 60 },
    { t0: A.ch6_start, t1: A.ship_w, lines: ["Ship a vacancy-", "matched copy"], size: 72 },
    { t0: A.ship_w, t1: A.defend_w, lines: ["Read it without", "the scanner"], size: 72 },
    { t0: A.defend_w, t1: A.open_w, lines: ["Every skill must hold up", "in conversation"], size: 64 },
    { t0: A.open_w, t1: A.master_w, lines: ["Open the stored file", "check the layout"], size: 64 },
    { t0: A.master_w, t1: A.ledger_w, lines: ["Master CV as root,", "one copy per role"], size: 68 },
    { t0: A.ledger_w, t1: A.spend_w, lines: ["Log the role, date,", "baseline, tweaks, rescan"], size: 64 },
    { t0: A.spend_w, t1: A.spend2_w, lines: ["Spend the five scans", "on real applications"], size: 64 },
    { t0: A.spend2_w, t1: A.demo_w, lines: ["Spend a scan on a real", "application"], size: 64 },
    { t0: A.demo_w, t1: A.log_w, lines: ["Same vacancy text", "in both runs"], size: 64 },
    { t0: A.log_w, t1: A.split_w, lines: ["Log the scan date", "in the production log"], size: 64 },
    { t0: A.split_w, t1: A.account_w, lines: ["The split test holds", "when the advert stays frozen"], size: 60 },
    { t0: A.account_w, t1: A.sub_w, lines: ["You stay accountable", "for every word"], size: 64 },
    { t0: A.sub_w, t1: A.next_start, lines: ["Subscribe for practical", "AI tools that help"], size: 68 },
  ];
  // Chapter tag, top right (mono, ochre). One tag per chapter; the hook/intro shows the split test.
  const tags: { t0: number; t1: number; text: string }[] = [
    { t0: 0, t1: A.ch1_start, text: "THE SPLIT TEST" },
    { t0: A.ch1_start, t1: A.ch2_start, text: "CHAPTER 1 · FREEZE THE VACANCY" },
    { t0: A.ch2_start, t1: A.ch3_start, text: "CHAPTER 2 · RUN THE OPENING SCAN" },
    { t0: A.ch3_start, t1: A.ch4_start, text: "CHAPTER 3 · SORT THE GAPS" },
    { t0: A.ch4_start, t1: A.ch5_start, text: "CHAPTER 4 · REWRITE THE PROOF" },
    { t0: A.ch5_start, t1: A.ch6_start, text: "CHAPTER 5 · RESCAN" },
    { t0: A.ch6_start, t1: A.next_start, text: "CHAPTER 6 · SHIP THE COPY" },
  ];
  const tag = tags.find((g) => t >= g.t0 && t < g.t1);
  return (
    <>
      {tag ? (
        <div style={{ position: "absolute", left: L.tagX, top: L.tagY, width: 528, textAlign: "right",
          fontFamily: FONT_M, fontWeight: 500, fontSize: 26, color: C.ochre, whiteSpace: "nowrap" }}>
          {tag.text}
        </div>
      ) : null}
      {list.map((h, i) => {
        if (t < h.t0 || t >= h.t1) return null;
        const op = i === 0 ? 1 : ramp(t, h.t0, 0.12); // frame 0 is fully visible
        return (
          <div key={i} style={{ position: "absolute", left: L.headX, top: L.headY, width: L.headW, opacity: op * breathe(t) }}>
            {h.lines.map((ln, j) => (
              <div key={j} style={{ fontFamily: FONT_U, fontWeight: 700, fontSize: h.size, lineHeight: 1.05,
                letterSpacing: "-0.02em", color: C.onDark, whiteSpace: "nowrap",
                // Frame 0: line 1 + panel carry the frame, line 2 fades in 0.15-0.55s (S35 Defect 3
                // fix: the fade is the s=1 big beat; frame 0 still carries proof).
                opacity: i === 0 && j === 1 ? ramp(t, 0.15, 0.4) : 1 }}>
                {ln}
              </div>
            ))}
            {h.sub ? (
              <div style={{ marginTop: 18, fontFamily: FONT_M, fontWeight: 500, fontSize: 36, color: C.onDark,
                opacity: ramp(t, 0.15, 0.4) * pulse(t) }}>
                {h.sub}
              </div>
            ) : null}
          </div>
        );
      })}
    </>
  );
};
