# LF12 Package — "Jobscan CV Keyword Match: 6 Steps"

Long-form AI For Work, English, Dec 8 slate, Resume & job-hunting Branch.
Title LOCKED (33 chars): **Jobscan CV Keyword Match: 6 Steps**.
Hook first sentence LOCKED (byte-identical): "6 keyword fixes moving your Match Rate for $0, Jobscan actually shows which edits matter, but never waste scans before ATS reads your CV."

## 1. Status (3 Dec 2026, ~18:25 WIB)

**BLOCKED on D1 — TTS deviation (see production-brief-lf12.md §8).** Everything that does not
depend on the decision is DONE: script verified, Agnes plan received and fixed by hand, Fenrir TTS
(1 call) + loudnorm + auto-editor + whisper done, timeline builder + subtitle builder + SFX plan
written, Remotion project complete (Scanner, CvRail, Headlines, EndCard, Cursor, layout, tokens),
production brief, machine gate, finish script, description, thumbnail written.

**NOT done (blocked on D1):** real `timeline.json`, `subs.ass`, `sfx_events.json`, machine-gate CLEAN,
repo push. Nothing is pushed. No render triggered. No upload.

## 2. The blocker (D1) in one paragraph

Fenrir substituted one locked Ch5 sentence (~308–311s). Script: "That Match Rate is a Jobscan
visualization, not a score from the employer's ATS. The employer may run different systems,
screening prompts, ranking logic, or a human reader." Audio (verified twice): "That Match Rate is
a Jobscan visualization. Never an employer ATS score. Never a ranking. Never an interview promise."
Full script↔whisper diff ratio 0.9502; the ONLY structural divergence is script words #1009–1029
(21 words). The real `build_timeline_lf12.py` fails exactly at word #1011 'score' vs whisper
'employer'. Diagnostic proof (/tmp only): with the audio's sentence in a /tmp script copy, the
full alignment succeeds — diag timeline 397.933s, 11,938 frames, 100 anchors, 84 BEATS, max beat
gap 11.4s. Decision needed: (a) TTS retake (2nd Fenrir call; the model may repeat the substitution),
or (b) accept the audio and minimally adjust the script (re-run `check_antirep_lf12.py`; hook/title/
numbers unaffected). Do NOT bridge it silently in the aligner.

## 3. Files

Package home: `~/workspace/youtube-tools/longform/12-jobscan-keywords/`
- `script_en.txt` — locked script, 1,365 words
- `production-brief-lf12.md` — composition, story, beat map, thumbnail, decisions D1/D2/D3
- `check_antirep_lf12.py` — anti-rep checker (PASS: worst Jaccard 0.160, LCS max 3)
- `fenrir-raw.pcm` / `fenrir-norm.mp3` / `fenrir-edited.mp3` (397.733s) / `words.json` (1,373 tokens)
- `build_timeline_lf12.py` — timeline builder (100 anchors, 84 BEATS, ≤12s beat clock)
- `build_ass_lf12.py` — subtitle builder (1920×1080, `\pos(960,985)`, Urbanist SemiBold 60)
- `gen_sfx_events_lf12.py` — SFX plan (ding/click only, 0 keyboard)
- `tts_lf12.sh` — already run once (do NOT re-run without the D1 decision)
- `finish_lf12.sh` — steps 0–6 (anti-rep → mp3 → loudnorm → auto-editor → whisper → timeline+ass+check_subs+sfx → stage+push)
- `finish_lf12_after_render.sh` — SFX mix + mux `-preset medium -crf 18` (never CRF 20 veryfast) + numeric QC (`--kind long`)
- `machine_gate_lf12.sh` — the gate (see §5)
- `description.txt`, `thumbnail.txt` ("What the scanner finds first", 0 shared words with title)

Remotion project: `~/workspace/github-renders/remotion-lf12/`
- `src/`: Root.tsx, LF12.tsx, Scanner.tsx (Jobscan mock, landscape), CvRail.tsx, Headlines.tsx
  (59 segments — the beat clock), EndCard.tsx, Cursor.tsx (PARK 1256,560), FontGate.tsx,
  timeline.ts (REQUIRED = 100 anchors), anim.ts, layout.ts, tokens.ts, index.ts
- `public/`: `timeline.json` (BLOCKED — not yet built), `fonts/` (Urbanist.ttf, DMMono-Regular.ttf,
  DMMono-Medium.ttf — copy from remotion-s35/public/fonts/ before push)
- `package.json` (remotion 4.0.481, React ^18.3.1), `package-lock.json`, `tsconfig.json`, `remotion.config.ts`

## 4. After the D1 decision (exact steps)

1. **Option (a) retake:** re-run `tts_lf12.sh` (2nd Fenrir call, same locked script), then steps 2–5.
   **Option (b) script-adjust:** edit `script_en.txt` minimally to match the audio sentence, re-run
   `check_antirep_lf12.py` (must still PASS), update the locked word count in `machine_gate_lf12.sh`
   (1365 → 1356) and in `production-brief-lf12.md`, then steps 2–5.
2. Re-run the audio chain (loudnorm → auto-editor → whisper) if the audio changed (option a);
   if only the script changed (option b), re-run whisper only if needed — the audio is unchanged,
   so `words.json` stands; rebuild the timeline from the existing `words.json`.
3. `python3 build_timeline_lf12.py --words words.json --script script_en.txt --out public/timeline.json`
   (run from the package home; it writes `public/timeline.json` there), then
   `cp public/timeline.json ~/workspace/github-renders/remotion-lf12/public/timeline.json`.
   Expected: ~397.9s, ~11,938 frames, 100 anchors, max beat gap ≤12s. Verify the numbers from the
   output — do not quote the diagnostic numbers as final.
4. `python3 build_ass_lf12.py` → `subs.ass`; `python3 gen_sfx_events_lf12.py` → `sfx_events.json`.
5. `./machine_gate_lf12.sh` — must print `GATE CLEAN: render allowed` (0 FAIL, 0 open ASSUMPTION).
   If it fails, fix and re-run; do not render on a failing gate.
6. Push `remotion-lf12/` to chayud99-cmyk/ai-for-work-renders (PUBLIC) with `push_one.py` (new files)
   / `push_update.py` (updates — push_one.py cannot update existing files, needs blob SHA).
   Verify repo byte-identical with local (sha256 + cmp). Fonts via browser (binary).
7. Parent triggers the render via browser: project=remotion-lf12, composition=LF12,
   output_name=lf12, segments=8. Workflow `remotion-lf.yml` (matrix+concat proven 18:02 WIB 3 Dec).
8. After the artifact downloads: `./finish_lf12_after_render.sh`, then the 7-step QC Panel.
   Warehouse only after Panel LOLOS. Never upload from this package.

## 5. Machine gate

`./machine_gate_lf12.sh` → `machine-gate-report.md`. Covers: binaries, all files present,
py_compile + bash -n, script/title/thumbnail/numbers (1356 words, hook byte-identical, 0 em dash,
0 banned words, no 30/90, real Jobscan numbers, thumbnail 0 shared words), Remotion 4.0.481 pins,
timeline + anchor cross-check (EVERY `A.<name>` in src/, `at: "..."` in Scanner METRICS,
`A["..."]` in gen_sfx_events.py — each must exist in timeline.json; REQUIRED == SPEC; BEATS
strictly monotonic, max gap ≤12s; headline segments t1 > t0 in time), headline width ≤1160px
(PIL, Urbanist 700). Open assumptions: A1 baseline keyword list (settled), A2 D1 decision
(settles only when the brief says SETTLED + the real timeline builds from the decided script),
A3 soft-baseline 53.85% provenance (SETTLED — corrected, see D3).

## 6. Numbers (all real, measured 2026-12-03)

Match Rate 42% → 76%, Formatting 50% → 86.67%, Hard Skills 17.65% → 61.11%, Soft Skills 0% →
61.54% (D3 SETTLED — report 13801458). Free tier: 5 resume scans/month + 5 ATS & recruiter
findings. 7 hard terms move; 4 hard + 2 soft stay missing; Administrative systems status UNKNOWN
(never mark either way); 3+3 paywall rows names UNKNOWN ("+3 more").

## 7. Rules that bind this package

FULL REMOTION, no still-image tempelan, no new text pills. Fenrir-EN only. Keyboard SFX BANNED
totally. 0 em dash, 0 banned phrases. No channel name in content. Subtitle 1 fixed line
center-bottom. Big beat per 12s (long-form). Cursor moves only on clicks, then parks. No zoom.
SFX click/ding only, synced to actions. Match Rate = Jobscan visualization, NEVER an employer
ATS score. Never invent a specific missing keyword as a scan result (baseline missing list =
TIDAK TAHU where unrecorded).

## 8. Agnes defects fixed by hand

Agnes (agnes-3.0-flash) supplied the scene plan. Fixed by hand: cursor must not hover/click
headline text; "split screen" wrong (used S35 CvRail two-card pattern); Ch3 bucket mapping wrong
(7 terms moving is the result, not bucket content); thumbnail "42 to 76: Fix Keywords" rejected
(chosen: "What the scanner finds first"); no count-up, no scale pop, no positional motion, no
end-card callback as a question.

## 9. QC Panel (after render + finish)

Run the 7-step QC Panel (long-form). qc_phone_sim + qc_sfx_diff are Shorts-only — do not run them
for LF12. Warehouse only after Panel LOLOS. Description chapter times in `description.txt` are
from the DIAGNOSTIC timeline — re-verify them against the real timeline before upload.
