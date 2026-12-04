# S36 production package: Teal CV Target Title: Job Seekers Add It in 3 Steps

Builder: package builder (Muse). Advance stock for Dec 8, warehouse only, DO NOT upload.
Builder does NOT give a QC verdict. QC Panel v2.4a decides.

## 0. Status (read first)

- **GATE CLEAN on the production machine (2026-12-04).** `machine_gate.sh` ends "GATE CLEAN: render allowed" (0 FAIL, 0 open ASSUMPTION). `check_anchors_layers.py` exit 0 (32 anchors read, 36 keys, 8 segments t1>t0). TypeScript `tsc --noEmit` exit 0 (remotion 4.0.481).
- **FIX LOOP #6 READY TO PUSH (2026-12-04 ~16:30 WIB, after Panel v2.4a run #6 TIDAK LOLOS on render #5).** Both brains converge on visual-payoff-by-5s (Gemini 1 Defect 2 [11e] + Super VL Defect 2 [8e]): no VISUAL solution proof by 5s (flip at 5.80s); the spoken payoff ("Teal" 4.20-4.54, "add" 4.92-5.16) was NOT accepted as visual proof — the spoken-only redefinition from fix loop #5 was REJECTED by both brains. Fixes (all opacity-only, zero jitter, no script/hook/title change): new anchor `teal_w` 4.20 (word "Teal") — Target Titles section band + empty field light up ochre when "Teal, add" is spoken (band 0.6 + field fill 0.65 + solid border 1.0, win 1.2s; interval 4-5s 2.21, was 0.29; visible in a single frame at t=5); new anchor `guess_w` 7.28 (word "guess") — timer row ochre glow 0.7 (win 0.9s; intervals 7-8s 2.35, 8-9s 2.37, raised from 0.6 after measuring 2.05/2.07). D1 payoff REDEFINED AGAIN: VISUAL (field highlight, build asserts `teal_w` <= 5.0s) + spoken (Teal/add end by 5.5s, kept). Rebuttals (no fix): Gemini Defects 1/3/4 + Super VL Defects 1/3 (all misreads, measured + proven by frame/source). Verified on real local Remotion stills (scratch `~/workspace/youtube-tools/s36-fixloop6/`, 40 stills): frame-0 aHash byte-identical to render #5 (Hamming 0, H1 18 vs S35 / 50 vs S34 / 19 vs S33); motion mean 4.46 (bar 3.0); longest no-big-beat run 5s (starts ~10s, max 6s). Timeline 39.367s, 1181 frames, 36 anchors. Gates: machine_gate.sh GATE CLEAN, check_anchors_layers.py exit 0 (32 anchors read, 36 keys, 8 segments), seo_check.py Tier 1 PASS exit 0, tsc clean. Staged copy `~/workspace/github-renders/remotion-s36/` synced. Re-render requested: Actions run #18 (remotion-s34.yml, project=remotion-s36, composition=S36, output_name=s36). Full record: revision-log.md "Fix loop #6".
- **FIX LOOP #5 READY TO PUSH (2026-12-04 ~08:15 WIB, after Panel v2.4a TIDAK LOLOS on re-panel #2).** Panel defects: Gemini 1 Rule 9 repeated as binding + expanded (tool 'Teal' + verb 'add' must be spoken in the first 5s) + static 0-3s (two consecutive panels) + payoff 3-5s. Fixes: hook rewritten (25 words, hookscore 92, was 91) — "8 a.m., Maya sent your CV, no target title, Teal, add, but which role..." — 'Teal' ends 4.54s, 'add' ends 5.16s (words.json); new anchor cv_w 1.94 + CV panel ochre glow 0.18 at cv_w-0.3 (intervals 1-2s 2.54, 2-3s 2.55, both >= 2.0); D1 payoff REDEFINED (parent decision): the spoken 'Teal, add' IS the payoff — flip_w 5.80 / timer_start 6.92 now land within the hook (build asserts <= hook_end 9.34, not <= 5.0s). Rebuttals (no fix): Gemini Defect 4 cursor (misread, proven) + Super VL typography (misread, proven). Verified on real local Remotion stills (scratch `~/workspace/youtube-tools/s36-fixloop5/`, 8 stills): frame-0 aHash byte-identical to render #4 (H1 18 vs S35 / 50 vs S34 / 19 vs S33); longest no-big-beat run 2s (starts ~3s, max 6s). TTS re-record (ONE Fenrir-EN call, key1 429 -> key2): fenrir-edited.mp3 38.867s; timeline 39.367s, 1181 frames, 34 anchors. Gates: machine_gate.sh GATE CLEAN (99 PASS, 0 FAIL, 0 ASSUMPTION), check_anchors_layers.py exit 0, seo_check.py Tier 1 PASS exit 0, tsc clean. Staged copy `~/workspace/github-renders/remotion-s36/` synced. Re-render requested: Actions run #16 (remotion-s34.yml, project=remotion-s36, composition=S36, output_name=s36) - queues after S37 #4 finish. Full record: revision-log.md "Fix loop #5".
- **FIX LOOP #4 READY TO PUSH (2026-12-04 ~12:40 WIB, after Panel v2.4a TIDAK LOLOS on re-render #3).** Panel defects: qc_frame1fps FAIL (7s opening run, no big beat t=0-7) + Gemini 1 static stretches (~11s, 23-28s) + Super VL payoff proof missing at 3-5s + ending without a specific CTA. Fixes (all opacity-only, zero jitter, no script/hook/title change, no new anchors): CvTimer danger flash grows to a panel-wide salmon wash at flip_w 3.74 (intervals 3-4s 2.76, 4-5s 2.73, both >= 2.0); TealMock Target Titles section band full strength at target_w 9.42 + field ochre fill/border at field_open 10.46; credits bar ochre pulse at 23.84 ('two'); CV title box success-green pulse at 26.32 ('target'); EndCard Subscribe pill (ochre, y 1020-1100, visible at t=33.6). Verified on real local Remotion stills (scratch `~/workspace/youtube-tools/s36-fixloop4/`, 37 stills): longest no-big-beat run 4s (starts ~8s, max 6s) - PASS; motion mean 4.56 (lower bound, no burned subtitles); frame-0 aHash byte-identical to fix-loop-#2 hash (H1 18 vs S35). Gates re-run after fix: machine_gate.sh GATE CLEAN (99 PASS, 0 FAIL, 0 ASSUMPTION), check_anchors_layers.py exit 0, seo_check.py Tier 1 PASS exit 0, tsc clean. Staged copy `~/workspace/github-renders/remotion-s36/` synced. Re-render requested: Actions run #13 (remotion-s34.yml, project=remotion-s36, composition=S36, output_name=s36) - queues BEHIND LF13 #2 (running) and S37 #3 (queued after LF13). Full record: revision-log.md "Fix loop #4".
- TTS done (ONE Fenrir-EN call, key1 429 -> key2 custom.gemini2, fix loop #5 re-record 2026-12-04): `fenrir-raw.pcm` 1,893,646 bytes → `fenrir-edited.mp3` 38.867s, 311,469 bytes, md5 4b2e5c73df6ec7237452322b1abfafc0. `words.json` 97 whisper tokens → 96 aligned script words. Timeline 39.367s, 1181 frames, 36 anchors. `subs.ass` 29 events, 96 words, 0 overlaps, check_subs SAMA PERSIS. `subs.srt` + `subs.vtt` 29 cues, 96 words. `sfx_events.json` 27 events (4 click, 23 ding), 0 keyboard.
- No mp4 exists yet, and none was faked. The render runs on GitHub Actions (public repo, $0) - this package NEVER renders locally. The project is staged at `~/workspace/github-renders/remotion-s36/` (src + configs + timeline.json); fonts go via the browser task.
- NOT verified here: visual render (never rendered; the GitHub artifact must be eyeballed against section 6 after download), the "Suggest Summary" label + 3 summary options (UNVERIFIED in-app labels, see D5), the exact Teal in-app screens (RAN IN THE TOOL: N).

## 1. Run order (production machine)

```bash
cd ~/workspace/youtube-tools/shorts/36-en-teal-target-title
./machine_gate.sh     # must end "GATE CLEAN" (0 FAIL, 0 open ASSUMPTION), else stop
./tts_s36.sh          # ONE Fenrir-EN call, refuses to run twice - DONE 2026-12-04, do NOT re-run
./finish_s36.sh       # loudnorm -16 > auto-editor > whisper > timeline/ass/sfx > anchor gate > stage + push to GitHub
# parent: browser task uploads the 3 fonts to remotion-s36/public/fonts/ and triggers
#   workflow 'Remotion render' (remotion-s34.yml) with project=remotion-s36, composition=S36, output_name=s36
# then download artifact 's36' to out/short36-en-remotion-novideo.mp4, verify sha256, and run:
./finish_s36_after_render.sh   # SFX mix > mux > numeric QC
# then QC Panel v2.4a (section 9). Warehouse only on LOLOS. DO NOT UPLOAD (advance stock Dec 8).
```

Steps 0-5 of `finish_s36.sh` are DONE (run 2026-12-04 00:48-00:52 WIB). What remains for the coordinator: step 6 (push the staged copy - the local stage at `~/workspace/github-renders/remotion-s36/` is done, the `push_one.py` loop was NOT run), the font upload, the workflow trigger, the artifact download, and `finish_s36_after_render.sh`.

## 2. Rotation self-check (vs the ledger copy, last rows S30, S34, S35)

| Axis | S36 | S30 | S34 | S35 |
|---|---|---|---|---|
| Composition | split-screen-vertical | grid-full-bleed (diff) | split-screen-horizontal (diff) | centered-panel (diff) |
| Ground | oxide #8C3B2F | dark #1A1712 (diff) | cream #FFF6E8 (diff) | info #2563EB (diff) |
| Story | countdown-flip | date-to-expiry-check (diff) | problem-alert-order (diff) | assemble-sort (diff) |
| Mock UI | Teal target-title field + AI summary generator + recruiter-skim timer | quote-calendar + formula-editor (diff) | Jobscan layout scanner + CV parse-order view (diff) | Jobscan Match Report + tailored-copy rail (diff) |
| Hook shape | story-scene | statement (diff) | Warning (diff) | The Reveal (diff) |

Anti-rep re-check on the final script (2026-12-04): Jaccard max 0.181 vs S34, LCS max 3, rotation 4/4. PASS.

## 3. Fixed Template v2.3 declarations (labels exact)

- `Frame 0:` Headline "Maya sent your CV / with no target title" (Urbanist 700 72px, white on oxide) + sub-line "At 8 a.m. · role unclear" + Maya's CV (name + contact, blank target-title space with ROLE UNCLEAR tag) + full skim timer + the Teal mock in its initial state (Contact Information filled, Target Titles empty). Complete at t=0; the second headline line fades in over 0.15-0.55s for the first-second beat (S35 lesson).
- `Payoff by 5s (REDEFINED fix loop #6, parent decision):` the VISUAL Target Titles field highlight + the SPOKEN "Teal" + "add" in the first ~5s. When the voice says "Teal, add" ("Teal" 4.20-4.54s, "add" 4.92-5.16s, words.json), the Target Titles section band + the empty field light up ochre (`teal_w` 4.20s, win 1.2s, band 0.6 + field fill 0.65 + solid border 1.0) — a STATE change in the mock, visible in a single frame at t=5 (interval 4-5s 2.21). The spoken-only redefinition from fix loop #5 was REJECTED by both brains in Panel run #6 (Gemini 1 Defect 2 + Super VL Defect 2: the spoken payoff is not visual proof); the build now asserts `teal_w` <= 5.0s (the spoken assertions — "Teal" + "add" end by 5.5s — are kept). The countdown-flip is the story device, NOT the 5s payoff: the blank target-title space flips to ROLE UNCLEAR at `flip_w` 5.80s and the recruiter-skim timer starts at `timer_start` 6.92s; `build_timeline.py` FAILS the build if either lands after `hook_end` 9.34s. (D1: the 25-word hook now occupies the first 9.34s, so no flip can land by 5s while narration=picture holds.)
- `Mock shows process:` section select, field focus, role typed character by character (no keyboard sound), Save click, title lands in the CV, Suggest Summary click, Generating state, 3 options forming one by one, one option selected, unsupported claim struck in review, Save summary click, credits note. It is a faithful MOCK recreated from the Teal docs (RAN IN THE TOOL: N), NOT a real screen recording (see decisions D3-D5).
- `Ending:` Recap = "A clear target title tells the reader the role" (title + summary highlighted in the CV) + Subscribe click on "Subscribe for the complete summary workflow" + next video named and shown on the dark end card with the hook callback line "No target title, role unclear": "Teal AI Professional Summary for Job Seekers: 6 Steps".

## 4. Scene plan (every time is a whisper anchor, never a guessed second)

Measured anchors (timeline.json, 39.367s, 1181 frames, 36 anchors). `build_timeline.py` asserts story order, visual payoff (`teal_w` <= 5.0s) + spoken payoff ("Teal" + "add" end by 5.5s), flip/timer within the hook (<= `hook_end`), and no beat gap > 6s (longest measured gap 4.79s, next_start to end).

| Anchor (time) | SHOT: Subject + Action | Cursor / SFX |
|---|---|---|
| t=0 .. `hook_end` 9.34 | Headline + Maya's CV (blank title space, ROLE UNCLEAR tag) + full timer + Teal initial state | ding 0.15 |
| `cv_w` 1.94 | CV panel glows ochre as the voice says "CV" (opening beat, intervals 1-2s 2.54, 2-3s 2.55) | — |
| `teal_w` 4.20 | Target Titles section + empty field light up ochre as the voice says "Teal, add" (VISUAL payoff, interval 4-5s 2.21) | — |
| `flip_w` 5.80 | Blank title space flashes danger, ROLE UNCLEAR tag goes full opacity | ding |
| `timer_start` 6.92 | Skim bar starts draining, "3 steps left" | ding |
| `guess_w` 7.28 | Timer row glows ochre as the voice says "guess" (beat in the 7-9s gap, intervals 7-8s 2.35, 8-9s 2.37) | — |
| `teal_open` 9.92 | Teal mock opens (Contact Information row shown) | ding |
| `target_w` 11.80 | Target Titles section selected (row highlight) | ding |
| `field_open` 12.96 | Target-title field takes focus (ochre ring) | ding |
| `type_start` 15.02 .. `type_end` 17.22 | Role typed character by character, caret follows (NO sound) | ding at `type_end` |
| `save_click` 17.37 | Cursor clicks Save | click, ding +0.35 (title lands in CV at `title_lands` 17.86) |
| `summary_w` 18.82 | Summary section opens | ding |
| `suggest_click` 19.92 | Cursor clicks Suggest Summary, Generating state | click |
| `options_w` 21.06 | 3 option cards form one by one (+0.4, +0.8) | ding x3 |
| `option_pick` 22.28 | Option 2 selected (ochre border + check); step chip 2 flips done | ding |
| `review_w` 23.66 | Editor opens; "expert in every tool" struck at +0.3 | ding x2 |
| `save2_click` 25.63 | Cursor clicks Save summary; cleaned summary lands in CV, step chip 3 flips done | click, ding +0.35 |
| `credits_w` 26.00 | Dark credits bar: "Free plan: 2 AI summary credits · 1 used · 1 left" | ding |
| `recap_w` 29.08 .. `recap_end` 31.54 | CV shown again, title + summary boxes get ochre highlight | ding |
| `sub_w` 31.98, `sub_click` 32.48 | Cursor clicks Subscribe, button flips to Subscribed, checkmark lands +0.8 | click, ding +0.1, ding +0.8 |
| `next_start` 34.58 .. `end_last` 38.74 | Dark end card, hook callback + "Next" + title word by word | ding, ding at `nt_teal`, ding at `nt_six` |

SFX file is generated by `gen_sfx_events.py` into `sfx_events.json` (4 click + 23 ding, kinds only ding/click, 0 keyboard) and mixed by the existing `make_sfx.py`.

## 5. Hard-rule compliance

No still images, no text pills (status marks are drawn icons, buttons are 16-32px radius), no ScanLine, no Puddle, no decorative progress bar (the skim bar is the story device, it drains on measured anchors), no zoom, no scale pops. All content entrances are opacity or in-place clip reveals (ZERO JITTER). No moving highlight band: the title-box danger flash and the ochre focus ring are fixed outlines fading in place. Cursor is drawn only around a click, tip lands in empty button padding, then returns to PARK (860,925), the empty gap between the two panels. Subtitle is burned by ffmpeg (one line, \pos(540,1450)), not by Remotion. Palette = DESIGN.md tokens only (oxide ground #8C3B2F, surface cards, ochre accent, white headlines on oxide ~7.6:1). No channel name anywhere. No "teal.co" anywhere (machine gate greps). Result numbers are FINAL values, never count-ups (Panel lesson from S34 run 4); the only in-progress states are the "Generating…" text and the draining timer bar.

## 6. QC shot list (hook frame first; for the executor to fill `template-checklist.json` from frame evidence)

1. n=0 (literal first frame): headline readable (white on oxide), Maya's CV with blank title space + ROLE UNCLEAR tag, timer bar full, Teal panel with Contact Information + empty Target Titles. Not empty; conflict plus proof present at frame 0.
2. t=1.94 (`cv_w`) content crops: CV panel ochre glow as the voice says "CV" (opening beat, intervals 1-2s 2.54, 2-3s 2.55). t=4.20 (`teal_w`): Target Titles section + field light up ochre as the voice says "Teal, add" (VISUAL payoff, interval 4-5s 2.21). t=7.28 (`guess_w`): timer row ochre glow as the voice says "guess" (intervals 7-8s 2.35, 8-9s 2.37). t=5.80 (`flip_w`) and t=6.92 (`timer_start`): blank space danger flash, timer bar draining (countdown-flip, within the hook).
3. `type_end`, `save_click`+0.5, `title_lands`: typed role in the field, Save clicked, "Administrative Assistant" in the CV title box + green check.
4. `options_w`+0.9, `option_pick`, `review_w`+0.5: 3 option cards readable, option 2 picked (ochre border + check), "expert in every tool" struck through in danger red + "Unsupported claim removed".
5. `save2_click`+0.5 and `credits_w`: cleaned summary in the CV + Teal panel ("Administrative Assistant with experience in calendars and scheduling."), credits bar "Free plan: 2 AI summary credits · 1 used · 1 left".
6. `recap_w`+0.5: title + summary boxes highlighted ochre. `sub_click`+0.5, last frame: Subscribed state, end card with hook callback + title exact "Teal AI Professional Summary for Job Seekers: 6 Steps".
7. Spellcheck list of ALL on-screen text: Maya sent your CV, with no target title, At 8 a.m. · role unclear, Open your resume, in Teal, Add the exact role, you are applying for, Generate a summary, from your resume, Review every claim, before saving, Free Teal includes, two AI summary credits, A clear target title, tells the reader the role, Subscribe for the, complete summary workflow, Maya, CV, sent 8 a.m., RECRUITER SKIM, steps left, TITLE FOUND, Add title, Draft summary, Review + save, TARGET TITLE, No target title, ROLE UNCLEAR, Administrative Assistant, PROFESSIONAL SUMMARY, No summary yet, Teal Resume Builder, tealhq.com, Contact Information, Maya · maya@email.com, Target Titles, Add a target title, Order: Contact Information, Target Titles, Professional Summary, Save, Saved, Suggest Summary, Generating…, Choose a summary, Detail-oriented Administrative Assistant skilled in records, filing, and Microsoft Office, Review the summary, expert in every tool, Unsupported claim removed, Save summary, Free plan: 2 AI summary credits · 1 used · 1 left, Subscribe, Subscribed, No target title, role unclear, Next, Teal AI Professional Summary for Job Seekers: 6 Steps.
8. Numbers: 8 a.m., 3 steps, 2 AI summary credits (1 used, 1 left), 3 options, 1 title, 6 Steps. No other numbers are claimed. The timer carries no seconds claim.
9. Cursor parking: tip never on a word. Check the click frames (Save 17.37, Suggest Summary 19.92, Save summary 25.63, Subscribe 32.48).

## 6b. SEO package items (C1/C4)

- Upload filename: `short36-en-teal-target-title.mp4` (set in `finish_s36.sh`). Muse may rename to the hyphenated headline phrase at upload.
- Spoken query in the first 5 s (FIX LOOP #5 2026-12-04): the hook now speaks "Teal" + "add" in the first 5 s ("8 a.m., Maya sent your CV, no target title, Teal, add, but which role..."), so the tool + the fix are named early (Gemini 1 Rule 9, repeated as binding in re-panel #2). The exact phrase "Teal CV target title job seekers" is NOT spoken verbatim (the title carries it). Title "Teal CV Target Title: Job Seekers Add It in 3 Steps". On-screen phrase in the first 3 s: "Maya sent your CV with no target title" (headline, unchanged).
- Final 5 s: spoken + visual watch-next naming "Teal AI Professional Summary for Job Seekers: 6 Steps".
- Description + fictional persona note: `description.txt`. Thumbnail headline: `thumbnail.txt` ("ROLE UNCLEAR", shares no title word).
- Branch: Resume & job-hunting (lead branch).

## 7. ASSUMPTIONS (each blocks render until its settle command passes; `machine_gate.sh` runs them)

| # | Assumption | Settle command |
|---|---|---|
| A1 | Teal verification record confirms Target Titles order + 2 credits | `grep` on `teal-verification-2026-12-04.md` - SETTLED 2026-12-04 |
| A2 | Gemini TTS pcm is s16le 24000 Hz mono | `grep -qE 's16le\|24000' tests-final/run_v2.sh` |
| A3 | `build_ass_s36.py` header equals the S17 builder header | diff the header + Style line vs `build_ass_short17_en.py` |
| A4 | Urbanist.ttf has a weight axis | `python3 -c "from PIL import ImageFont as F;f=F.truetype('$HOME/.fonts/Urbanist.ttf',64);f.set_variation_by_axes([600])"` |
| A5 | How `gemini_tts.py` selects key 2 on 429 | `python3 tests-final/gemini_tts.py --help` (has `--connection custom.gemini2`) |
| A6 | `check_antirep_all.py` CLI usage | `python3 check_antirep_all.py --help` |
| A7 | `import faster_whisper` works in the whisper venv | `~/workspace/venvs/whisperx-test/bin/python -c 'import faster_whisper'` |
| A8 | Anti-rep PASS on the final script | run `check_antirep_all.py` on the final script; PASS exit 0, 2026-12-04 |
| A9 | `react ^18.3.1` matches the S19-Remotion project | compare with `shorts/19-en-turboscribe-remotion/package.json` |
| A10 | Font files in public/fonts match the verified hashes | `cd public/fonts && sha256sum -c SHA256SUMS` |

## 8. Decisions (from production-brief-s36.md - read it for the full text)

- **D1 payoff by 5s CORRECTED AGAIN (fix loop #6, parent decision):** the payoff is the VISUAL Target Titles field highlight (`teal_w` 4.20s) + the SPOKEN "Teal" + "add" in the first ~5s. The spoken-only redefinition from fix loop #5 was REJECTED by both brains in Panel run #6 (Gemini 1 Defect 2 [11e] + Super VL Defect 2 [8e]: the spoken payoff is not visual proof — no visual solution proof existed by 5s, flip at 5.80s). The 25-word hook now occupies the first 9.34s; the countdown-flip (flip_w 5.80 / timer_start 6.92) is the story device and must land within the hook. `build_timeline.py` now asserts `teal_w` <= 5.0s (visual payoff, binding) alongside the spoken assertions.
- **D2 loudnorm -16** (bible governs; the brief states no value).
- **D3 typed role "Administrative Assistant" is ILLUSTRATIVE mock input** (branch running example; no live run).
- **D4 summary option texts are ILLUSTRATIVE mock copy** (not real Teal output); option 2's unsupported claim "expert in every tool" is struck in review.
- **D5 "Suggest Summary" + 3 options UNVERIFIED** (verification doc items 6-7, OUTSTANDING - needs the Bos to sign in at app.tealhq.com). If the live check refutes them, the mock gets re-cut before upload.
- **D6 timer is a visual device, no seconds claim.**
- **D7 Maya contact line is ILLUSTRATIVE** (555 fictional range).
- **D8 length:** 96-word script, real length 39.367s measured (edited audio 38.867s, fix loop #5 re-record).
- **D9 SEO spine:** no "small business" in title/description/speech (audience is job seekers); Tier 1 yt-seo may flag it.
- **D10 hook is 25 words** (brevity 93, not 100; hookscore 92, FIX LOOP #5 2026-12-04 — was 91). Locked; do not "fix" by cutting a word.

## 9. QC Panel v2.4a command (executor runs it; the builder does not)

```bash
python3 ~/workspace/youtube-tools/run_qc_panel.py --video short36-en-teal-target-title.mp4 \
  --script script_en.txt --kind short \
  --composition "split-screen-vertical" --ground "oxide #8C3B2F" \
  --story "countdown-flip" --mock-ui "Teal target-title field + AI summary generator + recruiter-skim timer" \
  --hook-shape story-scene --topic "Teal CV target title: add the role in 3 steps, AI summary, review before saving" \
  --style "oxide ground, split-screen-vertical, Teal Resume Builder mock above the CV + skim timer" \
  --template-checklist template-checklist.json \
  --seo-title "Teal CV Target Title: Job Seekers Add It in 3 Steps" --seo-query "Teal CV target title job seekers" --seo-tool "Teal" --seo-desc description.txt \
  --out qc-panel-report.md
# blank checklist: run_qc_panel.py --emit-checklist-template template-checklist.json
```

If Panel returns TIDAK LOLOS: fix, re-render, re-Panel. Warehouse only on LOLOS. DO NOT UPLOAD (advance stock Dec 8).
