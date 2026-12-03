# S35 production package: Jobscan CV Tailoring for Jobs: 5 Scans

Builder: Agnes API (scene plan) + Muse (assembly, fallback after the Claude free cap hit 2026-12-03 14:48 WIB; the saved Claude chat https://claude.ai/chat/7dd7b3ba-f4f4-4553-94e0-ad18ba4af9ef is the backup, resumable 19:30 WIB). Advance stock for Dec 8, warehouse only, DO NOT upload.
Builder does NOT give a QC verdict. QC Panel v2.4a decides. Super VL is MANDATORY (the S34 one-time waiver does NOT apply).

## 0. Status (read first)

- **GATE CLEAN on the production machine (2026-12-03).** `machine_gate.sh` ends "GATE CLEAN: render allowed" (0 FAIL, 0 open ASSUMPTION). A1 is SETTLED: the baseline keyword list is verified from the live Jobscan fresh scan (report 13801458, reproduces 42% exactly) and recorded in `scan/KEYWORD-FINDINGS.md`.
- No TTS, `words.json`, `subs.ass` or mp4 exists yet, and none was faked. They are produced by `tts_s35.sh` then `finish_s35.sh` on the production machine. The render itself runs on GitHub Actions (public repo, $0) - this package NEVER renders locally.
- Verified here: `py_compile` x4, `bash -n` x4, locked script (98 words, first sentence == locked hook 91 The Reveal, title 38 chars, no em dash, no banned word, no 30/90), thumbnail shares no title word, SPEC sequences resolve (each exactly 1 hit in the script), `timeline.ts` REQUIRED == SPEC (35 anchors).
- NOT verified here: Remotion type-check and visual render (never rendered; the GitHub artifact must be eyeballed against section 6 after download).

## 1. Run order (production machine)

```bash
cd ~/workspace/youtube-tools/shorts/35-en-jobscan-tailor-cv
./machine_gate.sh     # must end "GATE CLEAN" (0 FAIL, 0 open ASSUMPTION), else stop
./tts_s35.sh          # ONE Fenrir-EN call, refuses to run twice
./finish_s35.sh       # loudnorm -14 > auto-editor > whisper > timeline/ass/sfx > stage + push to GitHub
# parent: browser task uploads the 3 fonts to remotion-s35/public/fonts/ and triggers
#   workflow 'Remotion render' (remotion-s34.yml) with project=remotion-s35, composition=S35, output_name=s35
# then download artifact 's35' to out/short35-en-remotion-novideo.mp4, verify sha256, and run:
./finish_s35_after_render.sh   # SFX mix > mux > numeric QC
# then QC Panel v2.4a (section 9). Warehouse only on LOLOS. DO NOT UPLOAD (advance stock Dec 8).
```

## 2. Rotation self-check (vs the ledger copy, last rows S29, S30, S34)

| Axis | S35 | S29 | S30 | S34 |
|---|---|---|---|---|
| Composition | centered-panel | chart-first-fullscreen (diff) | grid-full-bleed (diff) | split-screen-horizontal (diff) |
| Ground | info #2563EB | warm paper #FFFDF8 (diff) | dark #1A1712 (diff) | cream #FFF6E8 (diff) |
| Story | assemble-sort | chart-to-decision (diff) | date-to-expiry-check (diff) | problem-alert-order (diff) |
| Mock UI | Jobscan CV-to-job Match Report + tailored-copy rail | Julius chart (diff) | quote-calendar + formula-editor (diff) | Jobscan layout scanner + CV parse-order view (diff) |

Anti-rep re-check on the final script (coordinator, 2026-12-03): Jaccard max 0.167 vs S34, LCS max 3, rotation 4/4. PASS.

## 3. Fixed Template v2.3 declarations (labels exact)

- `Frame 0:` Headline "Here's which words / cost you interviews" (Urbanist 700 80px, onInfo white on the info-blue ground) + sub-line "5 scans for $0 · Match Rate 42%" (real scans, 2026-12-03), complete at t=0. Under it the Jobscan match-report panel (Match Rate 42% and Formatting 50% as FINAL values, no count-up) and the tailored-copy rail (Master CV + Tailored copy v2).
- `Payoff by 5s:` The first missing-term chip lands on the spoken words "which words" (`term1`); all 12 chips land by `hook_end`. `build_timeline.py` FAILS the build if `term1` lands after 5.0s. Change is visible: chips fade in one by one with an ochre landing flash.
- `Mock shows process:` upload click, file chip arrives, job description lines fill, "Scanning…" state, baseline findings arrive (11 missing hard terms as chips), terms are checked against experience (7 green checks, 3 grey skips, 1 unmarked), the tailored copy gains the 7 supported terms in sync, "Scan again" click, rescan lands at FINAL 76% / 86.67% (no count-up) with "+34 points", 4 terms still missing, recap, 5 plan squares fill, Subscribe flips. It is a faithful MOCK built from the measured scans, NOT a real screen recording (see decision D1).
- `Ending:` Recap = "Master CV unchanged" + "One tailored copy per role" (two ticks) and "without changing your facts". Subscribe click on "Subscribe and get the full breakdown". Next video named and shown on the dark end card with the hook callback line "The words that cost you interviews": "Jobscan CV Keyword Match: 6 Steps".

## 4. Scene plan (every time is a whisper anchor, never a guessed second)

The brief's 1-second beat map cannot be used as clock times: the locked hook sentence alone is about 7 to 8 s of speech and "Paste" is not spoken until it ends. Beats are anchored to spoken words (narration = subtitle = picture). `build_timeline.py` asserts story order, payoff <= 5.0 s and no beat gap > 6 s.

| Anchor (from words.json) | SHOT: Subject + Action | Cursor / SFX |
|---|---|---|
| t=0 .. `hook_end` | Headline + Match Rate 42% + Formatting 50% (final) + 12 term chips landing one by one | ding 0.15, ding at `term1`, +1.25, +2.5 |
| `hook_five` | Soft-skills line arrives ("Soft skills: 13 missing · 0 matched") | ding |
| `upload_w` | Panel cuts to uploader, headline "Paste your CV and chosen posting" | none |
| `upload_click` | Cursor clicks Upload resume, file chip Morgan_CV.docx arrives | click, ding +0.35 |
| `jd_click` .. `jd_done` | Cursor clicks the JD box, 3 lines fill in place (NO keyboard sound) | click, ding at `jd_done` |
| `scan_click` .. `scan_end` | Cursor clicks Scan resume, "Scanning…" state, results layer arrives with final 42% / 50% | click, ding |
| `check_start` | Baseline findings shown (all 12 chips landed) | ding |
| `add_start` .. `add_end` | Terms checked one by one: 7 green checks (supported), 3 grey skips, Administrative systems unmarked; the tailored copy gains the 7 terms in sync | ding at `add_start`, +1.5, at `add_end` |
| `master_w` | Headline "Keep a master CV / save a tailored copy" | ding |
| `save_w` | Tailored copy gains a term | ding |
| `plan_five` .. `plan_end` | Five squares fill one by one ("resume scans per month") | ding x5 |
| `rescan_click` | Cursor clicks Scan again, "Scanning…" state | click |
| `rescan_click`+0.8 | FINAL 76% / 86.67% land (no count-up), "+34 points" | ding |
| `rescan_click`+1.0 | Still-missing list arrives (4 named terms) + "7 terms added · 4 still missing" | ding |
| `recap_w` | Recap lines: "Master CV unchanged", "One tailored copy per role" | ding |
| `sub_click` | Cursor clicks Subscribe, button flips to "Subscribed", checkmark lands +0.8 | click, ding +0.1, ding +0.8 |
| `next_start` .. `end_last` | Dark end card, hook callback + "Next" + title word by word | ding, ding at `nt_jobscan`, ding at `nt_six` |

SFX file is generated by `gen_sfx_events.py` into `sfx_events.json` (5 click + 27 ding, kinds only ding/click, 0 keyboard) and mixed by the existing `make_sfx.py`.

## 5. Hard-rule compliance

No still images, no text pills (status marks are drawn icons, buttons are 20 to 28px radius), no ScanLine, no Puddle, no decorative progress bar (only a "Scanning…" text state), no zoom, no scale pops. All content entrances are opacity or in-place clip reveals (ZERO JITTER). No moving highlight band: chip landings are fixed chips fading in place with an ochre flash. Cursor is drawn only around a click, tip lands in empty button padding, then leaves (park point is the gap between the panel and the rail, x880 y1020). Subtitle is burned by ffmpeg (one line, \pos(540,1450)), not by Remotion. Palette = DESIGN.md tokens only (info blue #2563EB ground, onInfo white headlines; blue never carries ink text). No channel name anywhere. No 30 vs 90 anywhere. Result numbers are FINAL values, never count-ups (Panel lesson from S34 run 4).

## 6. QC shot list (hook frame first; for the executor to fill `template-checklist.json` from frame evidence)

1. n=0 (literal first frame): headline readable (white on blue), Match Rate 42% + Formatting 50% visible, no empty screen.
2. t=2.5s and t=4.5s content crops: term chips landing and readable (payoff by 5s).
3. `upload_click`+0.5, `jd_done`, `scan_end`: file chip, 3 JD lines, baseline results.
4. `add_start`+1.0, `add_end`: green checks on the 7 supported terms, grey skips on Financial Statements / Information Services / Workday, Administrative systems UNMARKED (no check, no skip). Confirm the tailored copy gains the same 7 terms in sync.
5. `rescan_click`+1.0 and `recap_w`-0.5: FINAL 76% / 86.67% / +34 points, 4 still-missing terms, "7 terms added · 4 still missing".
6. `plan_end`: five filled squares. `recap_w`+0.5: recap lines spelled correctly.
7. `sub_click`+0.5, last frame: Subscribed state, end card with hook callback + title exact "Jobscan CV Keyword Match: 6 Steps".
8. Spellcheck list of ALL on-screen text: Jobscan, CV to job match, Match Rate, Formatting, Hard terms missing, Soft skills, 13 missing, 0 matched, Greets visitors, Inventory management, Maintaining Records, Managing calendars, Microsoft Office, Expense Reports, Reconciliation, Financial Statements, Information Services, Workday, Administrative systems, +3 more, Resume, Upload resume, Morgan_CV.docx, Job description, Managing calendars, Scheduling meetings, Expense reconciliation, Scan resume, Scanning, Scan again, Master CV, Alex Morgan, Administrative Assistant, Already matched, Powerpoint, Filing, Excel, One file, all experience, Tailored copy v2, Add only terms your experience supports, Missing after rescan, Administrative Tasks, 7 terms added, 4 still missing, resume scans per month, Master CV unchanged, One tailored copy per role, Subscribe, Subscribed, Next, The words that cost you interviews.
9. Numbers: 42, 50, 76, 86.67, +34 (76 minus 42 = 34), 5 squares = free plan 5, 14 hard missing / 13 soft missing (baseline), 11 hard matched / 8 soft matched (rescan). The baseline panel shows 11 named hard terms + "+3 more" (3 paywall, names UNKNOWN, never invented).
10. Cursor parking: tip never on a word. Check the click frames.

## 6b. SEO package items (C1/C4)

- Upload filename: `short35-en-jobscan-tailor-cv.mp4` (set in `finish_s35.sh`). Muse may rename to the hyphenated headline phrase at upload.
- Spoken query in the first 5 s: "Jobscan ... CV terms ... 5 scans for $0" is in the locked hook. Title "Jobscan CV Tailoring for Jobs: 5 Scans". On-screen phrase in the first 3 s: "Here's which words cost you interviews".
- Final 5 s: spoken + visual watch-next naming "Jobscan CV Keyword Match: 6 Steps".
- Description + fictional persona note: `description.txt`. Thumbnail headline: `thumbnail.txt` ("The words your resume is missing", shares no title word).
- Proposed Branch (none of the five fits): job search and resumes. Needs the Monday review before it becomes real.

## 7. ASSUMPTIONS (each blocks render until its settle command passes; `machine_gate.sh` runs them)

| # | Assumption | Settle command |
|---|---|---|
| A1 | Baseline keyword list is settled (fresh scan reproduces 42% exactly, report 13801458) | `grep -q 'BASELINE' scan/KEYWORD-FINDINGS.md && grep -q '13801458' scan/KEYWORD-FINDINGS.md` - SETTLED 2026-12-03 |
| A2 | Gemini TTS pcm is s16le 24000 Hz mono | `grep -nE 's16le|24000|pcm' ~/workspace/youtube-tools/tests-final/run_v2.sh` |
| A3 | `build_ass_s35.py` header equals the S17 builder header | diff the header + Style line vs `build_ass_short17_en.py` |
| A4 | Urbanist.ttf has a weight axis | `python3 -c "from PIL import ImageFont as F;f=F.truetype('$HOME/.fonts/Urbanist.ttf',64);f.set_variation_by_axes([600])"` |
| A5 | How `gemini_tts.py` selects key 2 on 429 | `python3 ~/workspace/youtube-tools/tests-final/gemini_tts.py --help` |
| A6 | `check_antirep_all.py` CLI usage | `python3 ~/workspace/youtube-tools/check_antirep_all.py --help` |
| A8 | The hook is classified `command`, not `question` (Gate 7) | run `check_antirep_all.py` on the final script; coordinator reports exit 0 on 2026-12-03 |
| A9 | `react ^18.3.1` matches the S19-Remotion project | compare with `shorts/19-en-turboscribe-remotion/package.json`, copy its deps if different |

## 8. Decisions needed from the Bos (not blockers for the build, each deviates from the brief or bible)

- **D1 mock vs real recording.** The brief says "real screen-record" and also "FULL REMOTION, no pasted stills". The builder has no Jobscan recording, so the mock is built from the measured scans. If real footage exists, tell me and the scanner layers get re-cut to it.
- **D2 "Administrative systems" status UNKNOWN.** It is missing in the baseline (named) but appears in NEITHER the rescan matched list (11) NOR the rescan named-missing list (4). It may be one of the 3 rescan paywall rows. The mock shows it with NO check and NO skip, and never claims it moves or stays. The tailored copy does NOT add it.
- **D3 "Administrative Tasks" in the rescan-missing list.** It was NOT in the baseline NAMED missing list (it may have been a baseline paywall row). The rescan panel labels the list "Missing after rescan", not "still missing", to avoid claiming it was named in the baseline.
- **D4 length.** Locked 98-word script plus pauses is longer than the 30 s target (REAL length is TIDAK TAHU until TTS). Shorts limit is fine; the 30 s beat map cannot be honoured without changing the script.
- **D5 loudnorm.** Brief says -14 LUFS, bible says I=-16. Brief governs here (-14).
- **D6 plan_five anchor.** The plan section contains no word "five" (the script says "Reserve each pass for a real application"). The 5 squares start filling when "real application" is spoken. The anchor is named `plan_five` because the squares ARE the 5 free scans.
- **D7 no count-ups.** Panel lesson from S34 run 4: a count-up stops on a middle number in a Panel frame and reads as a continuity defect (Super VL flagged 53% mid-animation). All result numbers in S35 are FINAL values; the only in-progress state is the "Scanning…" text.
- **D8 SEO spine.** Title, description lines 1 to 2 and speech contain no "small business" (audience is job seekers). The Tier 1 yt-seo check may flag it.
- **D9 Agnes scene plan defects fixed by hand.** The Agnes plan said "split screen" (wrong, S35 is centered-panel), "terms fly across the screen" (positional motion, banned by ZERO JITTER), "background shifts to blue" (ground is already blue), "Match Rate spins and lands" (count-up, banned by D7), end-card callback as a question (Gate 7 bans question hooks), "summary card pops up" (scale pop, banned). All were corrected in the assembly; Agnes was used for the plan prose only, the code is assembled from the proven S34 scaffold and the machine gate is the arbiter.

## 9. QC Panel v2.4a command (executor runs it; the builder does not)

```bash
python3 ~/workspace/youtube-tools/run_qc_panel.py --video short35-en-jobscan-tailor-cv.mp4 \
  --script script_en.txt --kind short \
  --composition "centered-panel" --ground "info #2563EB" \
  --story "assemble-sort" --mock-ui "Jobscan CV-to-job Match Report + tailored-copy rail" \
  --hook-shape command --topic "Jobscan CV tailoring: missing keywords, master CV vs tailored copy" \
  --style "info blue ground, centered-panel, Jobscan match-report mock over CV rail" \
  --template-checklist template-checklist.json \
  --seo-title "Jobscan CV Tailoring for Jobs: 5 Scans" --seo-query "Jobscan tailor CV for job seekers" --seo-tool "Jobscan" --seo-desc description.txt \
  --out qc-panel-report.md
# blank checklist: run_qc_panel.py --emit-checklist-template template-checklist.json
```

Super VL is MANDATORY. If Panel returns TIDAK LOLOS: fix, re-render, re-Panel. The S34 one-time waiver does NOT apply to S35.
