# LF13 Package — "Teal AI Professional Summary for Job Seekers: Create 6 Steps"

Long-form AI For Work, English, Dec 8 slate, Resume & job-hunting Branch.
Title LOCKED (60 chars): **Teal AI Professional Summary for Job Seekers: Create 6 Steps**.
Hook first sentence LOCKED (byte-identical, 92/100): "3 Teal AI options sharpen your vague CV opening in 6 steps, but which claim will your recruiter trust before you lose the interview?"

## 1. Status (4 Dec 2026, ~01:00 WIB)

**RENDER-READY — package complete, machine gate CLEAN, project staged for push.**
Fenrir TTS (1 call) + loudnorm + auto-editor + whisper done, timeline + subtitles + SFX plan
built from real words.json, Remotion project complete (TealPanel, SurveyPlane, Headlines,
EndCard, Cursor, layout, tokens), production brief, machine gate, finish scripts,
description (measured chapter times), thumbnail written.

**NOT done (coordinator/parent):** push `remotion-lf13/` to chayud99-cmyk/ai-for-work-renders
(`./finish_lf13.sh` step 6 does it via git), trigger the GitHub Actions render
(`remotion-lf.yml`, project=remotion-lf13, composition=LF13, output_name=lf13, segments=8),
download the artifact, run `./finish_lf13_after_render.sh`, then the 7-step QC Panel.
No render triggered. No upload. No live Teal verification (RAN IN THE TOOL: N — needs the Bos).

## 1b. Status — FINISH + QC RUN 1: TIDAK LOLOS (4 Dec 2026 ~10:00 WIB)

Render #6 done (Actions ID 47246752022, Success, commit 3113811); finish mux
done (final 458.730s, 35,857,046 B, md5 823a6adf4dbbd2d547c65670578a774b;
check_subs SAMA PERSIS 1,563 kata; qc_motion LOLOS). **Video gate FAIL (exit 1):
C4 motion mean 1.85 < 3.0 + C6 title verb=False** (see revision-log.md for the
LF12 calibration comparison and the C6 parent decision). **qc_frame1fps FAIL:
22s static stretch, detik 359–380 (Chapter 5 retail rewrite) — only headline
swaps + subtitles, confirmed from frames.** Panel NOT run (correctly gated);
NOT warehoused, no Drive IDs, no ledger row, no upload. Fix loop needs parent
go-ahead + C6 decision first (add a visual beat inside 359–380s; proposal in
revision-log.md). Evidence: qc-finish-run1/ (frame1fps + video-gate outputs).

## 1c. Status — FIX LOOP #1: READY TO PUSH (title resolved — variant C, 4 Dec 2026 ~10:35 WIB)

C6 title: variant C "Teal AI Professional Summary for Job Seekers: Create 6 Steps"
(60 chars, title.py 100/100) adopted by parent decision. Fix loop #1 had revised
the title to a 66-char "Create It in" variant (84/100, below the 90 bar; 66 chars
also truncates on mobile, hiding "6 Steps") — rejected, no override; variant C is
the only ≥90 variant keeping phrase + verb + "6 Steps" (the "Verb It in N Steps"
pattern break is accepted — convention, not a gate). C4 scoped to Shorts-only in
template_stress_test.py (SKIP on long-form, verified in situ: LF13 run-1 mp4
--video PASS with C4 SKIP + C6 PASS; S36 control --video PASS with C4 evaluated,
mean 4.79); frame1fps beat added at plain_w 369.94s (BEFORE card becomes the
revised plain opening in one instant step — real stills measure val[369] = 2.93,
max run 11s ≤ 12s). Machine gate CLEAN (94/0/0), anchor checker exit 0, tsc clean.
Staged copy `remotion-lf13/` is the edited project; parent copies to the worktree
at push.

Title is metadata, not rendered pixels — no re-render needed for the title switch.
Also flagged: S36/S37 spoken teases name the OLD title ("Next: Teal AI
Professional Summary for Job Seekers: 6 Steps.") — variant C makes the mismatch
ONE word ("Create"). Parent decided NOT to fix the teases (re-record + rebuild +
re-render of both Shorts outweighs a one-word spoken cross-promo mismatch).

## 2. Decisions (see production-brief-lf13.md §8)

- **D1 Engine: Remotion** (coordinator call — LF12's proven pipeline, 8-seg matrix).
- **D2 TTS timeout fix:** shared `gemini_tts.py` `timeout=120` → `600` (3x TimeoutError at ~121s
  before the fix; 4th attempt OK via key1 in ~140s). Backup `gemini_tts.py.bak-2026-12-04-lf13`.
- **D3 Alignment caps 8 → 16:** measured 11 whisper deletions + 9 skips, zero structural
  divergence — Fenrir read the locked script verbatim; script byte-identical, no D1.
- **D4 First payoff measured:** visual payoff opt_w 0.0s (Template v2.3 payoff by 5s MET);
  Ch3 generation three_w 207.62s (3:27.6) — past the brief's pre-audio "before 2:00" estimate.
- **D5 Beat-gap fixes:** added motivated_w, validate_w, generic_tgt; longest gap 11.94s.

## 3. Files

Package home: `~/workspace/youtube-tools/longform/13-teal-cv-summary/`
- `script_en.txt` — locked script, 1,547 words
- `production-brief-lf13.md` — composition, story, beat map, thumbnail, decisions D1–D5
- `check_antirep_lf13.py` — anti-rep checker (PASS: worst Jaccard 0.182, LCS max 4)
- `fenrir-raw.pcm` (23,019,406 B) / `fenrir-norm.mp3` / `fenrir-edited.mp3` (458.233s) / `words.json` (1,550 tokens)
- `public/timeline.json` — 458.367s, 13,751 frames, 103 anchors, 86 BEATS
- `subs.ass` (303 events) / `subs.srt` / `subs.vtt` (303 cues) / `sfx_events.json` (63 events: 4 click, 59 ding, 0 keyboard)
- `build_timeline_lf13.py` — timeline builder (103 anchors, 86 BEATS, ≤12s beat clock)
- `build_ass_lf13.py` — subtitle builder (1920×1080, `\pos(960,985)`, Urbanist SemiBold 60)
- `gen_sfx_events_lf13.py` — SFX plan (ding/click only, 0 keyboard)
- `tts_lf13.sh` — already run once (do NOT re-run without a Bos-ordered retake)
- `finish_lf13.sh` — steps 0–6 (anti-rep → mp3 → loudnorm → auto-editor → whisper → timeline+ass+check_subs+sfx → stage+push via git)
- `finish_lf13_after_render.sh` — SFX mix + mux `-preset medium -crf 18` (never CRF 20 veryfast) + numeric QC (`--kind long`)
- `machine_gate_lf13.sh` — the gate (see §5)
- `description.txt` (measured chapter times), `thumbnail.txt` ("TOO GENERIC", 0 shared words with title),
  `lf13-caption-en.txt` (title + description for upload), `template-checklist.json` (pre-render: frame items NOT YET VERIFIED)

Remotion project: `~/workspace/github-renders/remotion-lf13/`
- `src/`: Root.tsx, LF13.tsx, TealPanel.tsx (Teal Resume Builder mock), SurveyPlane.tsx (generic summary + audit matrix),
  Headlines.tsx (78 segments — the beat clock), EndCard.tsx, Cursor.tsx (PARK 920,560), FontGate.tsx,
  timeline.ts (REQUIRED = 103 anchors), anim.ts, layout.ts, tokens.ts, index.ts
- `public/`: `timeline.json`, `fonts/` (Urbanist.ttf, DMMono-Regular.ttf, DMMono-Medium.ttf — copied from remotion-lf12)
- `package.json` (remotion 4.0.481, React ^18.3.1), `package-lock.json`, `tsconfig.json`, `remotion.config.ts`

## 4. Render + QC (exact steps, parent)

1. `./finish_lf13.sh` — re-runs steps 0–5 (idempotent) then step 6 stages + pushes
   `remotion-lf13/` to chayud99-cmyk/ai-for-work-renders via git (gh CLI login already done;
   push_one.py is the documented fallback). Verify the remote path `remotion-lf13/` exists after.
2. `./machine_gate_lf13.sh` — must print `GATE CLEAN: render allowed` (0 FAIL, 0 open ASSUMPTION).
   If it fails, fix and re-run; do not render on a failing gate.
3. Parent triggers the render via browser: workflow `remotion-lf.yml` with
   project=remotion-lf13, composition=LF13, output_name=lf13, segments=8. Report the run ID + URL.
4. Download the artifact 'lf13' to out/ as lf13-remotion-novideo.mp4, verify sha256
   against render-report.txt, then run `./finish_lf13_after_render.sh` (mux + QC).
5. Run the 7-step QC Panel (long-form). Warehouse only after Panel LOLOS. Never upload from this package.

## 5. Machine gate

`./machine_gate_lf13.sh` → `machine-gate-report.md`. Covers: binaries, all files present,
py_compile + bash -n, script/title/thumbnail/Teal facts (1547 words, hook byte-identical,
0 em dash, 0 banned words, no 30/90, "two AI summary credits" + "three options" present,
teal.co absent, thumbnail 0 shared words), Remotion 4.0.481 pins,
timeline + anchor cross-check (EVERY `A.<name>` in src/, `at: "..."` in TealPanel,
`A["..."]` in gen_sfx_events.py — each must exist in timeline.json; REQUIRED == SPEC; BEATS
strictly monotonic, max gap ≤12s; headline segments t1 > t0 in time), headline width ≤1160px
(PIL, Urbanist 700). Open assumptions: A1 Teal verification recorded (settled by the coordinator's
verification note — no contradiction found), A2 RAN IN THE TOOL: N documented (live sign-in
outstanding, needs the Bos — does NOT block render; the mock is labelled recreated-from-docs),
A3 first-payoff deviation documented (D4: three_w 207.62s measured vs "before 2:00" estimate;
visual payoff opt_w 0.0s per Template v2.3).

## 6. Numbers (all real, measured 2026-12-04)

3 Teal options, 2 free AI summary credits (Teal's own blog + 6 independent sources),
summary uses resume info + matched job description. Correct site tealhq.com.
Script 1,547 words; TTS 23,019,406 B PCM; edited audio 458.233s; whisper 1,550 tokens;
timeline 458.367s, 13,751 frames, 103 anchors, 86 BEATS, longest gap 11.94s.
Subs 303 events, check_subs EXACT MATCH. SFX 63 events (4 click, 59 ding).
Anti-rep PASS (worst J 0.182 vs LF10, LCS ≤4). check_anchors_layers.py exit 0
(94 anchors read, 85 segments t1>t0). tsc --noEmit clean.

## 7. Rules that bind this package

FULL REMOTION, no still-image tempelan, no new text pills. Fenrir-EN only. Keyboard SFX BANNED
totally. 0 em dash, 0 banned phrases. No channel name in content. Subtitle 1 fixed line
center-bottom. Big beat per 12s (long-form). Cursor moves only on clicks, then parks. No zoom.
SFX click/ding only, synced to actions. Teal labels "Suggest Summary" / "Use Professional Summary"
are UNVERIFIED live — shown as the locked script words them, labelled recreated-from-docs.
The two examples are fictional, never testimonials. Never claim the tool was run (RAN IN THE TOOL: N).

## 8. QC Panel (after render + finish)

Run the 7-step QC Panel (long-form). qc_phone_sim + qc_sfx_diff are Shorts-only — do not run them
for LF13. Warehouse only after Panel LOLOS. template-checklist.json is pre-filled pre-render
(frame items NOT YET VERIFIED) — the Panel re-fills it from frames after render.
