import React from "react";
import { C, FONT_M, FONT_U } from "./tokens";
import { L } from "./layout";
import { Anch } from "./timeline";
import { breathe, pulse, ramp } from "./anim";

type Hd = { t0: number; t1: number; lines: string[]; size: number; sub?: string };

// Every headline matches what the voice says at that second (narration = subtitle = picture).
// Ground is warm sand #F4EAD8, so headlines are ink (never cream on the sand ground).
// Left-aligned, x=96, width 1160 (the chapter tag owns the right 528px).
// The headline IS the long-form beat clock: it changes at every BEATS anchor (<= 12s apart),
// so no stretch of the video runs without a big visual change.
export const Headlines: React.FC<{ t: number; A: Anch }> = ({ t, A }) => {
  const list: Hd[] = [
    // Frame 0 = the hook with the visual payoff: three Teal options forming beside a generic summary.
    { t0: 0, t1: A.sharpen_w, lines: ["3 Teal options", "sharpen a vague CV"], size: 72, sub: "Which claim will the recruiter trust?" },
    { t0: A.sharpen_w, t1: A.hook_claim, lines: ["Sharpen your vague", "CV opening in 6 steps"], size: 64 },
    { t0: A.hook_claim, t1: A.sits_w, lines: ["Which claim will", "your recruiter trust?"], size: 60 },
    { t0: A.sits_w, t1: A.broad_w, lines: ["A summary sits", "near the top"], size: 72 },
    { t0: A.broad_w, t1: A.signal_w, lines: ["Broad phrases", "say very little"], size: 72 },
    { t0: A.signal_w, t1: A.teal_w, lines: ["They do not signal", "what you actually do"], size: 60 },
    { t0: A.teal_w, t1: A.credits_w, lines: ["Teal reads your resume", "plus the job post"], size: 60 },
    { t0: A.credits_w, t1: A.draft_w, lines: ["Two free credits", "on the free plan"], size: 68 },
    { t0: A.draft_w, t1: A.vet_w, lines: ["Draft a more", "specific summary"], size: 68 },
    { t0: A.vet_w, t1: A.ch1_start, lines: ["Draft, then vet", "every claim"], size: 72 },
    { t0: A.ch1_start, t1: A.start_w, lines: ["Find what the summary", "fails to say"], size: 60 },
    { t0: A.start_w, t1: A.identify_w, lines: ["Start with the CV", "you would send"], size: 64 },
    { t0: A.identify_w, t1: A.generic_w, lines: ["Does it name", "a real position?"], size: 68 },
    { t0: A.generic_w, t1: A.motivated_w, lines: ["A generic summary", "leans on personality"], size: 60 },
    { t0: A.motivated_w, t1: A.validate_w, lines: ["Motivated, adaptable,", "passionate"], size: 64 },
    { t0: A.validate_w, t1: A.ex1_w, lines: ["Hard to validate", "from one paragraph"], size: 64 },
    { t0: A.ex1_w, t1: A.ex1_quote, lines: ["Example one:", "admin assistant"], size: 72 },
    { t0: A.ex1_quote, t1: A.ex1_gap, lines: ["Hardworking professional,", "excellent communication"], size: 56 },
    { t0: A.ex1_gap, t1: A.ex2_w, lines: ["No admin experience", "named at all"], size: 68 },
    { t0: A.ex2_w, t1: A.ex2_quote, lines: ["Example two:", "retail supervisor"], size: 68 },
    { t0: A.ex2_quote, t1: A.ex2_gap, lines: ["Experienced team player,", "a passion for success"], size: 56 },
    { t0: A.ex2_gap, t1: A.jot_w, lines: ["No stock, no schedules,", "no proof"], size: 60 },
    { t0: A.jot_w, t1: A.ch2_start, lines: ["Jot down what you", "can substantiate"], size: 64 },
    { t0: A.ch2_start, t1: A.bring_w, lines: ["Assemble", "the resume info"], size: 72 },
    { t0: A.bring_w, t1: A.import_w, lines: ["Bring up Teal", "Resume Builder"], size: 72 },
    { t0: A.import_w, t1: A.recheck_w, lines: ["Import the CV,", "then vet the import"], size: 60 },
    { t0: A.recheck_w, t1: A.target_w, lines: ["Recheck titles,", "dates, experience"], size: 64 },
    { t0: A.target_w, t1: A.generic_tgt, lines: ["Name the target", "position"], size: 72 },
    { t0: A.generic_tgt, t1: A.admin_tgt, lines: ["Any office job", "is not a target"], size: 68 },
    { t0: A.admin_tgt, t1: A.admin_exp, lines: ["Admin assistant", "targets office coordinator"], size: 56 },
    { t0: A.admin_exp, t1: A.retail_tgt, lines: ["Records, appointments,", "documents, enquiries"], size: 56 },
    { t0: A.retail_tgt, t1: A.retail_exp, lines: ["Retail supervisor", "targets operations"], size: 64 },
    { t0: A.retail_exp, t1: A.mock_w, lines: ["Schedules, stock,", "escalations, reports"], size: 56 },
    { t0: A.mock_w, t1: A.ch3_start, lines: ["Use a mock resume,", "no personal details"], size: 60 },
    { t0: A.ch3_start, t1: A.profsec_w, lines: ["Generate with", "Teal AI"], size: 72 },
    { t0: A.profsec_w, t1: A.add_w, lines: ["Open Professional", "Summaries"], size: 72 },
    { t0: A.add_w, t1: A.suggest_w, lines: ["Add a summary,", "then Suggest Summary"], size: 60 },
    { t0: A.suggest_w, t1: A.three_w, lines: ["Suggest Summary:", "three options form"], size: 64 },
    { t0: A.three_w, t1: A.credits2_w, lines: ["Three options,", "two credits"], size: 72, sub: "Free plan: 2 AI summary credits" },
    { t0: A.credits2_w, t1: A.watch_w, lines: ["Spend each credit", "carefully"], size: 68 },
    { t0: A.watch_w, t1: A.compare_w, lines: ["Watch the options", "appear"], size: 72 },
    { t0: A.compare_w, t1: A.admin_draft, lines: ["Compare each version", "against the resume"], size: 60 },
    { t0: A.admin_draft, t1: A.transformed_w, lines: ["A useful draft names", "real admin work"], size: 60 },
    { t0: A.transformed_w, t1: A.retail_draft, lines: ["Transformed office efficiency", "needs backing"], size: 56 },
    { t0: A.retail_draft, t1: A.revenue_w, lines: ["Team coordination,", "stock, reports"], size: 64 },
    { t0: A.revenue_w, t1: A.ch4_start, lines: ["Revenue claims need", "proof, or they go"], size: 60 },
    { t0: A.ch4_start, t1: A.audit_w, lines: ["Audit", "every claim"], size: 72 },
    { t0: A.audit_w, t1: A.title_w, lines: ["Vet the summary", "phrase by phrase"], size: 64 },
    { t0: A.title_w, t1: A.skill_w, lines: ["A title must match", "work you did"], size: 64 },
    { t0: A.skill_w, t1: A.metrics_w, lines: ["A skill must be", "demonstrable"], size: 68 },
    { t0: A.metrics_w, t1: A.percent_w, lines: ["Metrics need", "particular care"], size: 68 },
    { t0: A.percent_w, t1: A.trace_w, lines: ["A percentage proves", "nothing alone"], size: 64 },
    { t0: A.trace_w, t1: A.delete_w, lines: ["Trace the figure", "to its source"], size: 68 },
    { t0: A.delete_w, t1: A.vet_exp, lines: ["No record?", "delete the figure"], size: 68 },
    { t0: A.vet_exp, t1: A.consist_w, lines: ["Summary and experience", "must agree"], size: 60 },
    { t0: A.consist_w, t1: A.ch5_start, lines: ["Consistency is", "the goal"], size: 72 },
    { t0: A.ch5_start, t1: A.select_w, lines: ["Rewrite for", "the target position"], size: 64 },
    { t0: A.select_w, t1: A.centre_a, lines: ["Pick the strongest", "factual foundation"], size: 60 },
    { t0: A.centre_a, t1: A.sched_w, lines: ["Centre on admin work", "you can prove"], size: 60 },
    { t0: A.sched_w, t1: A.records_w, lines: ["Scheduling first", "if the post asks"], size: 64 },
    { t0: A.records_w, t1: A.centre_r, lines: ["Records first", "if accuracy leads"], size: 64 },
    { t0: A.centre_r, t1: A.invent_w, lines: ["Centre on operations", "you have done"], size: 60 },
    { t0: A.invent_w, t1: A.plain_w, lines: ["Lead with stock", "if inventory leads"], size: 64 },
    { t0: A.plain_w, t1: A.use_w, lines: ["Plain language,", "no filler adjectives"], size: 60 },
    { t0: A.use_w, t1: A.lock_w, lines: ["Use Professional Summary,", "revise, lock it in"], size: 56 },
    { t0: A.lock_w, t1: A.ch6_start, lines: ["Compare with the", "untouched original"], size: 64 },
    { t0: A.ch6_start, t1: A.return_w, lines: ["Vet the opening", "as a recruiter would"], size: 60 },
    { t0: A.return_w, t1: A.tgt_title, lines: ["Back to the top", "of the resume"], size: 68 },
    { t0: A.tgt_title, t1: A.aloud_w, lines: ["Title and summary", "must agree"], size: 64 },
    { t0: A.aloud_w, t1: A.broad2_w, lines: ["Say the opening", "aloud"], size: 72 },
    { t0: A.broad2_w, t1: A.compare_jd, lines: ["A list of generic", "qualities? Revise it"], size: 60 },
    { t0: A.compare_jd, t1: A.clear_w, lines: ["Compare with the", "real job description"], size: 60 },
    { t0: A.clear_w, t1: A.vet_all, lines: ["Save it under", "a clear title"], size: 68 },
    { t0: A.vet_all, t1: A.draft2_w, lines: ["Vet spelling, dates,", "every assertion"], size: 60 },
    { t0: A.draft2_w, t1: A.guarantee_w, lines: ["Each generation", "is a draft to recheck"], size: 60 },
    { t0: A.guarantee_w, t1: A.recap_w, lines: ["Specific is not", "a guarantee"], size: 68 },
    { t0: A.recap_w, t1: A.sub_w, lines: ["Assemble, generate,", "audit, tailor, vet"], size: 60 },
    { t0: A.sub_w, t1: A.next_start, lines: ["Subscribe for more", "AI workflows"], size: 68 },
  ];
  // Chapter tag, top right (mono, pine on sand). One tag per chapter; the hook/intro shows the survey.
  const tags: { t0: number; t1: number; text: string }[] = [
    { t0: 0, t1: A.ch1_start, text: "THE SURVEY" },
    { t0: A.ch1_start, t1: A.ch2_start, text: "CHAPTER 1 · FIND THE GAP" },
    { t0: A.ch2_start, t1: A.ch3_start, text: "CHAPTER 2 · ASSEMBLE THE INFO" },
    { t0: A.ch3_start, t1: A.ch4_start, text: "CHAPTER 3 · GENERATE WITH TEAL AI" },
    { t0: A.ch4_start, t1: A.ch5_start, text: "CHAPTER 4 · AUDIT EVERY CLAIM" },
    { t0: A.ch5_start, t1: A.ch6_start, text: "CHAPTER 5 · REWRITE FOR THE ROLE" },
    { t0: A.ch6_start, t1: A.next_start, text: "CHAPTER 6 · VET THE OPENING" },
  ];
  const tag = tags.find((g) => t >= g.t0 && t < g.t1);
  return (
    <>
      {tag ? (
        <div style={{ position: "absolute", left: L.tagX, top: L.tagY, width: 528, textAlign: "right",
          fontFamily: FONT_M, fontWeight: 500, fontSize: 26, color: C.pine, whiteSpace: "nowrap" }}>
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
                letterSpacing: "-0.02em", color: C.ink, whiteSpace: "nowrap",
                // Frame 0: line 1 + panels carry the frame, line 2 fades in 0.15-0.55s (S35 Defect 3
                // fix: the fade is the s=1 big beat; frame 0 still carries proof).
                opacity: i === 0 && j === 1 ? ramp(t, 0.15, 0.4) : 1 }}>
                {ln}
              </div>
            ))}
            {h.sub ? (
              <div style={{ marginTop: 18, fontFamily: FONT_M, fontWeight: 500, fontSize: 36, color: C.pine,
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
