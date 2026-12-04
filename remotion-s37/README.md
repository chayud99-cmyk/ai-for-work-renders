# S37 production package: Teal Improve CV Bullets: Job Seekers Fix Them in 3 Steps

Builder: package builder (Muse subagent), 2026-12-04. Advance stock for Dec 8, warehouse only, DO NOT upload.
Builder does NOT give a QC verdict. QC Panel v2.4a decides. Super VL is MANDATORY (no waiver exists for S37).

## 0. Status (read first)

- **STATUS 2026-12-04 ~16:15 WIB — FIX LOOP #5 DONE, READY TO PUSH (see revision-log.md):** danger fill di kotak duty bullet (lose_w 8.46, win 0.9 dtk, opacity 0.9 — kotak bullet terisi merah danger saat suara bertanya "before you lose the interview?"; interval 8-9 = 2.28, dulu 0.82; TIDAK ADA interval sub-2.0 lagi di 5-10 dtk) + rebuttal defect 2 Super VL (kursor, 4 klik) + defect 3 (ejaan, koma bukan titik), tanpa fix. Anchor baru lose_w 8.46 (38 anchor, durasi 39.333 dtk tidak berubah). Verifikasi stills nyata (40 stills 1fps, metode gate): motion mean 4.06 (bar 3.0), run terpanjang 4 dtk mulai ~0 dtk (mp4 ≤3 dtk karena subtitle); frame 0 aHash Hamming 0 vs render #5 (H1 16/30/39/18 tidak berubah); eyeball f270 (t=9) fill merah penuh, teks bullet terbaca penuh, tidak menutupi apapun; f240 (t=8) tanpa fill. Gates: machine_gate CLEAN, anchor checker exit 0 (35 anchor, 38 key, 15 segmen), seo Tier 1 PASS, tsc clean. Script/hook/title tidak berubah (97 kata, 93, 100/100). Staged copy synced (diff -r identik). NOT PUSHED (parent pushes). Re-render #6 antre setelah render Actions lain yang sedang jalan. TIDAK upload.

- **STATUS 2026-12-04 ~15:30 WIB — FIX LOOP #4 DONE, READY TO PUSH (see revision-log.md):** strip "5 free credits" solid ochre 780x90 di hook layer (hook_five 4.84, win 0.9 dtk → interval 4-5 = 3.62, 5-6 = 3.61, keduanya ≥2.0; gap 4-6 dtk hilang) + ledger step 01 selesai di suggest3 14.94 dtk (sel flip ke done ✓ sebelum 15 dtk; step 02 aktif 16.42 — boundary kini 2 event diskrit). Rebuttal: headline Super VL MISREAD (t≈6 dtk "Stop listing duties", bukan "Open..."); flag audit 15 dtk adjudikasi ke-3 parent (bacaan tetap: step 01 = 14.94 dtk, audit = step 02). Verifikasi stills nyata (40 stills 1fps, metode gate): motion mean 3.96 (bar 3.0), run terpanjang 4 dtk mulai ~0 dtk (mp4 ≤3 dtk karena subtitle); frame 0 aHash Hamming 0 vs render #4 (H1 16/30/39/18 tidak berubah). Gates: machine_gate CLEAN (em dash di komentar sempat FAIL, diganti koma), anchor checker exit 0 (34 anchor, 37 key, 15 segmen), seo Tier 1 PASS, tsc clean. Script/hook/title/timeline tidak berubah (97 kata, 93, 100/100, tanpa anchor baru). Staged copy synced (diff -r identik). NOT PUSHED (parent pushes). Re-render #5 ANTRI setelah S36 #5 (run #16, sedang jalan). TIDAK upload.

- **STATUS 2026-12-04 ~14:15 WIB — FIX LOOP #3 DONE, READY TO PUSH (see revision-log.md):** 4 beat ≥2.0 di stretch nyata (wash ochre sheet 0.12 di claim_w 6.72 → interval 6-7 = 2.57/2.62; wash ochre sheet 0.12 di improve_click 12.77 → interval 12-13 = 2.46/2.34; kartu option-2 flash danger 0.9 di metric_remove 20.66 → interval 20-21 = 2.15/2.19; 3 baris alasan flash ochre di acc_w/spec_w/exp_w → interval 28-30 = 3.19/4.07/2.66) + Subscribe pill di end card (ochre 360x80, y 1020-1100, terlihat penuh t=36) + rebuttal 8 flag Super VL/Gemini (ejaan koma, kursor klik, audit sequential, timestamp 3 dtk, loop-back ada, 15 dtk re-adjudikasi). Verifikasi stills nyata (Remotion headless Chromium, 40 stills 1fps, metode gate, tanpa subtitle bakar = lower bound): motion mean 3.78 (bar 3.0), run terpanjang tanpa beat 6 dtk (batas pas, mp4 akan lebih pendek karena subtitle); frame 0 aHash byte-identik dengan render #3 (Hamming 0 → H1 16/30/39/18 tidak berubah). Satu defect ketangkap + di-fix di stills (flash baris menutupi teks — overlay div menutupi flex text; diganti background rgba baris, teks kini terbaca di atas flash, interval tetap 3.20/4.03/2.59). Gates: machine_gate CLEAN, anchor checker exit 0 (34 anchor, 37 key, 15 segmen), seo Tier 1 PASS, tsc clean. Script/hook/title/timeline tidak berubah (97 kata, 93, 100/100, tanpa anchor baru). Staged copy synced (diff -r identik). NOT PUSHED (parent pushes). Re-render #4 ANTRI setelah push. TIDAK upload.

- **STATUS 2026-12-04 ~11:13 WIB — FIX LOOP #2 DONE, READY TO PUSH (see revision-log.md):** glow claim_w 6.72 dtk + Generating diperkuat (breathe tombol + ghost 0.5→0.9) + stagger saran 0.25 dtk (step 01 selesai 14.94 dtk < 15 dtk) + description 'small business' + kalibrasi qc_jitter_content10 (18 sampel drift 0 → PASS). Verifikasi stills nyata: cincin glow 6.749 px (bbox persis), tombol pucat di 13.5 dtk, kartu 3 mendarat di 15.1–15.3 dtk (mp4 lama: 0.000). Gates: machine_gate CLEAN, anchor checker exit 0 (34 anchor, 37 key), seo Tier 1 PASS, tsc clean; jitter in situ S37 PASS (18 sampel) + kontrol S36 PASS tidak berubah (54 sampel). Script/hook/title tidak berubah (97 kata, 93, 100/100). Staged copy synced (diff -r identik). NOT PUSHED (parent pushes). Re-render #3 ANTRI di belakang S36 re-render #3 + LF13 re-render #2. TIDAK upload.

- **STATUS 2026-12-04 ~10:35 WIB — RENDER #2 PANEL TIDAK LOLOS, tidak di-warehouse (see revision-log.md):** video gate PASS (H1 Hamming 16 vs S35 / 30 vs S30 / 39 vs S34 / 18 vs S36-new dari mp4 asli; C1–C7 PASS); finish bersih (check_subs SAMA PERSIS, motion 3.60, frame1fps LOLOS, SFX 30/30, phone-sim LOLOS). Panel: Gemini 1 TIDAK LOLOS (static stretch 5–9 dtk REAL + 11–14 dtk borderline), Super VL TIDAK LOLOS (15s-rule REAL-per-literal + ending-loopback MISREAD), machine gates FAIL: T1c description tanpa 'small business' (REAL, metadata) + qc_jitter_content10 18 sampel (kalibrasi, drift 0). Fix loop #2 menunggu keputusan parent. TIDAK upload.

- **STATUS 2026-12-04 ~02:55 WIB — H1 REDESIGN DONE, READY TO PUSH (fix loop #1 continued, see revision-log.md):** parent decision (joint with S36): sheet moved to LOWER-MIDDLE, panel y 900-1380 (was 600-1380); every layer reflowed into the 428px body (compressed JobBlock, inline button row, 62px/22px suggestion cards, one-line audit rail rows, one-line credit row, final layer drops the un-narrated "Before" recap); frame 0 now COMPLETE at t=0 (both headline lines + sub-line + sheet content visible). Verified on REAL Remotion stills rendered locally (not simulation): frame-0 aHash Hamming 16 vs S35 / 30 vs S30 / 39 vs S34 / 18 vs S36-new (bar >= 12, aim >= 16); C1 frame-0 stddev 89.6 (bar > 10); machine_gate.sh GATE CLEAN (97 PASS, 0 FAIL, 0 ASSUMPTION) + anchor checker exit 0 (33 anchors, 36 keys, 15 segments). Defects #2/#3 fixes intact (StepLedger + PARK untouched; cursor tips recomputed for the new button positions, all x 785..905). One NEW defect caught and fixed on the stills (Saved tag covered "bookings" on the 88px final card - moved to the label row, verified on the re-rendered still). Staged copy ~/workspace/github-renders/remotion-s37/ synced (src + timeline + fonts). NOT PUSHED (parent pushes). Re-render request: workflow remotion-s34.yml, project remotion-s37, composition S37, output_name s37. NO panel run, NO warehouse, NO upload on render #1.
- **STATUS 2026-12-04 ~02:00 WIB — RENDER #1 FAILED THE VIDEO GATE + 2 MACHINE GATES (fix loop #1, see revision-log.md):** template stress test --video FAIL (H1 frame-0 aHash Hamming 8 vs S35); qc_frame1fps FAIL (8s static stretch t~2-10s); qc_phone_sim TOLAK (cursor in crop band t=10.5/28.5). Fixes for #2 and #3 IMPLEMENTED in src/ (ledger step 01 activates at improve_hl 3.10s; PARK moved to (880,1750)); machine_gate.sh GATE CLEAN again (97 PASS) + anchor checker exit 0. H1 NOT fixed yet — needs a frame-0 composition decision by the parent, JOINT with S36 (S36's frame-0 hash is identical to S35's). NO panel run, NO warehouse, NO upload on render #1. Re-render only after the H1 fix lands.
- **GATE CLEAN on the production machine (2026-12-04, run twice: pre- and post-finish).** `machine_gate.sh` ends
  "GATE CLEAN: render allowed" (97 PASS, 0 FAIL, 0 open ASSUMPTION).
- **Shared anchor/layer checker exit 0 (mandatory pre-render gate):** `check_anchors_layers.py .` — PASS anchor
  cross-check (all 34 anchors read in src/ + gen_sfx_events.py exist in timeline.json, 37 keys) + PASS layer
  t1>t0 (all 15 segments: 7 headlines + 5 editor layers + 3 ledger steps).
- **TTS done, 1 call, key 1, no 429:** `fenrir-raw.pcm` 1,885,966 bytes (s16le 24000 Hz mono, 39.29s raw).
  `fenrir-edited.mp3` 38.967s after loudnorm I=-16 + auto-editor trim.
- **words.json: 99 whisper tokens -> 97 script words aligned, 0 warnings.** No Fenrir substitution: the first
  26 aligned words are the locked hook verbatim, the last 10 are the locked tease verbatim.
- **timeline.json: 37 anchors, duration 39.333s (1180 frames).** Payoff stamp 1.14s, highlight 3.10s (both
  <= 5.0s, asserted). Longest beat gap 4.65s after next_start (<= 6s, asserted). Fix loop #2 adds claim_w
  6.72s (bullet-box glow) and compresses the suggestion stagger to 0.25s (suggest3 lands 14.94s, step 01
  finishes before 15s).
- **subs.ass: 29 events, 97 words, 0 overlaps, all \pos(540,1450).** `check_subs.py` verdict: SAMA PERSIS.
  `short37-en-teal-duty-bullets.srt` + `.vtt`: 29 cues, 97 words (via ass_to_srt.py).
- **sfx_events.json: 30 events (4 click, 26 ding), 0 keyboard.**
- **Staged copy** `~/workspace/github-renders/remotion-s37/` diff-verified identical to the package
  (src + timeline.json + package.json). finish_s37.sh does NOT push — the coordinator owns push + trigger.
- NOT verified here: Remotion type-check and visual render (never rendered; the GitHub artifact must be
  eyeballed against section 6 after download), QC Panel v2.4a, numeric QC on the final mp4 (needs the render),
  template-checklist.json (blank template emitted, honestly unfilled — no frames exist yet).

## 1. Run order (production machine)

```bash
cd ~/workspace/youtube-tools/shorts/37-en-teal-duty-bullets
./machine_gate.sh     # must end "GATE CLEAN" (97 PASS, 0 FAIL, 0 open ASSUMPTION), else stop
./tts_s37.sh          # ONE Fenrir-EN call, refuses to run twice -- ALREADY RUN (fenrir-raw.pcm exists)
./finish_s37.sh       # loudnorm -16 > auto-editor > whisper > timeline/ass/sfx > stage (NO push) -- ALREADY RUN
python3 ~/workspace/youtube-tools/workflow-animation/check_anchors_layers.py .   # must exit 0 -- DONE, exit 0
# coordinator: push remotion-s37 to the render repo and trigger workflow 'Remotion render'
#   (remotion-s34.yml) with project=remotion-s37, composition=S37, output_name=s37
# then download artifact 's37' to out/short37-en-remotion-novideo.mp4, verify sha256, and run:
./finish_s37_after_render.sh   # SFX mix > mux > numeric QC
# then QC Panel v2.4a (section 9). Warehouse only on LOLOS. DO NOT UPLOAD (advance stock Dec 8).
```

## 2. Rotation self-check (vs the ledger copy, last rows S30, S34, S35)

| Axis | S37 | S30 | S34 | S35 |
|---|---|---|---|---|
| Composition | full-bleed | grid-full-bleed (diff) | split-screen-horizontal (diff) | centered-panel (diff) |
| Ground | pine #0F2E2B | dark #1A1712 (diff) | cream #FFF6E8 (diff) | info #2563EB (diff) |
| Story | 3-step-ledger | date-to-expiry-check (diff) | problem-alert-order (diff) | assemble-sort (diff) |
| Mock UI | Teal AI bullet generator + evidence audit rail | quote-calendar + formula-editor (diff) | Jobscan layout scanner + CV parse-order view (diff) | Jobscan Match Report + tailored-copy rail (diff) |

Anti-rep re-check on the final script (2026-12-04, exit 0): Jaccard max 0.186 vs S34, LCS max 3, rotation 4/4.
Hook shape command differs from the last 2 hooks (S34 warning, S35 thereveal).

## 3. Fixed Template v2.3 declarations (labels exact)

- `Frame 0:` Headline "Stop listing duties / on your CV" (Urbanist 700 80px, white on pine) + sub-line
  "1 bullet · 5 free credits" (DM Mono 40px) + the duty-only bullet ("Responsible for managing office
  schedules and handling administrative tasks.") on the full-bleed Teal editor sheet + the 3-step ledger
  (01 Improve / 02 Audit / 03 Save). The DUTY ONLY stamp fades in on "duties" (1.14s); the bullet text
  itself is visible at frame 0, so frame 0 already carries the conflict.
- `Payoff by 5s:` The DUTY ONLY stamp lands at 1.14s and the Improve with AI button highlights at 3.10s.
  `build_timeline.py` FAILS the build if either lands after 5.0s. Change is visible: red stamp + ochre button.
  (Deviation from brief.md §11 recorded in production-brief D1: the click itself lands on the spoken
  instruction at 12.77s, not by 5s — the brief's 1-second beat map is not clock time.)
- `Mock shows process:` bullet selected (click 10.17s), Improve with AI clicked (12.77s), "Generating…"
  state, 3 suggestions land one by one (14.44 / 14.94 / 15.44s, ghost slots first), evidence rail checks
  the claims (16.42s), the unsupported "30%" is flagged (19.42s) then struck through and removed (20.66s),
  5 free-credit squares fill (24.98–27.08s), Save clicked (28.13s, flips to Saved), recap ticks land on
  their spoken words (28.76 / 29.56 / 30.96s), Subscribe flips (32.48s). It is a faithful MOCK recreated
  from Teal's Help Center docs + official tutorial videos, NOT a real screen recording (see decision D1
  in the production brief + the Teal verification note). Unverified labels ("Improve with AI", credit
  display) are flagged in TealEditor.tsx, never presented as captured screens.
- `Ending:` Recap = "Accurate / Specific / Easy to explain" (three ticks) + "Before" struck-through original
  bullet + Subscribe flip + dark end card with hook callback "Stop listing duties" and the exact next title
  "Teal AI Professional Summary for Job Seekers: 6 Steps" word by word.

## 4. Scene plan (every time is a whisper anchor, never a guessed second)

The brief's 1-second beat map cannot be used as clock times: the locked hook sentence alone is 9.18s of
speech. Beats are anchored to spoken words (narration = subtitle = picture). `build_timeline.py` asserts
story order, payoff <= 5.0s and no beat gap > 6s.

| Anchor (from words.json) | SHOT: Subject + Action | Cursor / SFX |
|---|---|---|
| t=0 .. `hook_end` (9.18) | Headline + sub-line + duty bullet + ledger (step 1 upcoming) | ding 0.15, ding at `stamp` (1.14), ding at `improve_hl` (3.10), ding at `hook_five` (4.84) |
| `stamp` (1.14) | DUTY ONLY stamp lands on the bullet | ding |
| `improve_hl` (3.10) | Improve with AI button highlights ochre + ledger step 01 Improve fills ochre (fix loop #1: the mid-hook beat that breaks the 8s static stretch; was: step 01 activated at open_w 9.72) | ding |
| `open_w` (9.72) | Headline "Open a work-experience bullet in Teal"; editor layer swaps in (JobBlock selected, AI-suggestions ghost slots) | none |
| `select_click` (10.17) | Cursor clicks the duty bullet, selection outline lands | click, ding +0.35 |
| `improve_click` (12.77) | Cursor clicks Improve with AI, "Generating…" state | click |
| `suggest1/2/3` (14.44/14.94/15.44) | Three suggestion cards land one by one (ghost slots first) | ding x3 |
| `audit_start` (16.42) | Evidence rail appears; ledger step 2 goes active; options 1 and 3 get grey skip marks | ding |
| `metric_flag` (19.42) | "30%" clause flagged (danger underline); rail row 2 gets red flag | ding |
| `metric_remove` (20.66) | Clause struck through (danger, greyed); rail row 3 gets red cross | ding |
| `credit_w` (23.72) .. `credit_end` (27.08) | Credit strip appears; 5 squares fill from `credit_five` (24.98) | ding + 5 staggered dings |
| `save_w` (27.63) | Final bullet card appears; ledger step 3 goes active; "Before" struck-through original shown | none |
| `save_click` (28.13) | Cursor clicks Save bullet, button flips to Saved, Saved tag lands +0.3 | click, ding +0.1 |
| `acc_w` / `spec_w` / `exp_w` (28.76/29.56/30.96) | Recap ticks land: Accurate / Specific / Easy to explain | ding x3 |
| `sub_click` (32.48) | Cursor clicks Subscribe, button flips to Subscribed, checkmark lands +0.8 | click, ding +0.1, ding +0.8 |
| `next_start` (34.68) .. `end_last` (38.72) | Dark end card, hook callback + "Next" + title word by word | ding, ding at `nt_teal`, ding at `nt_six` |

SFX file is generated by `gen_sfx_events.py` into `sfx_events.json` (4 click + 26 ding, kinds only ding/click, 0 keyboard) and mixed by the existing `make_sfx.py`.

## 5. Hard-rule compliance

No still images, no text pills (status marks are drawn icons, buttons are 20 to 28px radius), no ScanLine, no Puddle, no decorative progress bar (only a "Generating…" text state), no zoom, no scale pops. All content entrances are opacity or in-place clip reveals (ZERO JITTER). No moving highlight band: suggestion landings are fixed cards fading in place with an ochre flash. Cursor is drawn only around a click, tip lands in empty button padding, then returns to the empty pine strip below the sheet (x 880..898, y 1750..1777; fix loop #1: the old left-padding park (x 16..48, y 1000..1035) put the cursor transit in the 20:9 phone crop band and failed qc_phone_sim). Subtitle is burned by ffmpeg (one line, \pos(540,1450)), not by Remotion. Palette = DESIGN.md tokens only (pine ground #0F2E2B, surface #FFFDF8, ochre #E3A72F, ink #1E2A26; white headlines on pine, never ink on pine). No channel name anywhere. No "30" in the script (the 30% lives only in the mock audit, where it is removed). Result numbers are FINAL values, never count-ups (the 5 credit squares fill by opacity, not by counting).

## 6. QC shot list (hook frame first; for the executor to fill `template-checklist.json` from frame evidence)

1. n=0 (literal first frame): headline readable (white on pine), duty bullet visible, ledger visible, no empty screen.
2. t=1.14s and t=3.10s content crops: DUTY ONLY stamp landed and readable; Improve with AI button ochre (payoff by 5s).
3. `select_click`+0.5, `improve_click`+0.5, `suggest3`+0.5: bullet selected (ochre outline), "Generating…" state, all 3 suggestion cards landed and readable.
4. `audit_start`+1.0, `metric_remove`+0.5: evidence rail 3 rows with check / flag / cross; option 2 clause "cutting double-bookings by 30%" struck through in red; options 1 and 3 carry grey skip marks.
5. `credit_end` and `save_click`+0.5: five filled squares + label "Free Teal includes 5 AI bullet-generation credits"; final bullet "Coordinated weekly schedules and meeting bookings using the shared calendar." + Saved tag + Save button flipped to Saved.
6. `exp_w`+0.5: recap ticks Accurate / Specific / Easy to explain + "Before" struck-through original bullet.
7. `sub_click`+0.5, last frame: Subscribed state + checkmark; end card with hook callback "Stop listing duties" + title exact "Teal AI Professional Summary for Job Seekers: 6 Steps".
8. Spellcheck list of ALL on-screen text: Stop listing duties, on your CV, 1 bullet, 5 free credits, Teal Resume Builder, Work experience, Administrative Assistant, Northside Community Clinic, Responsible for managing office schedules, and handling administrative tasks, DUTY ONLY, Improve with AI, 3 AI options, Generating, AI suggestions, Managed office schedules and handled administrative tasks, Coordinated weekly schedules and meeting bookings, cutting double-bookings by 30%, Updated the shared calendar with weekly meetings and appointments, Evidence check - option 2, What did you do, Coordinated schedules and bookings, What changed, 30% fewer double-bookings, claimed, What evidence supports it, No record of the 30%, Free Teal includes 5 AI bullet-generation credits, Final bullet, Save bullet, Saved, Why this version works, Accurate, matches real work, Specific, names the work, Easy to explain, say it in an interview, Before, Subscribe, Subscribed, Next, Stop listing duties, Teal AI Professional Summary for Job Seekers, 6 Steps.
9. Numbers: 1 bullet, 5 free credits (verified), 3 options (verified), 30% (flagged and removed, never in the final bullet), 5 squares = free plan 5, 01/02/03 ledger steps. The final bullet contains no number.
10. Cursor parking: tip never on a word. Check the click frames (select 10.17, improve 12.77, save 28.13, subscribe 32.48).

## 6b. SEO package items (C1/C4)

- Upload filename: `short37-en-teal-duty-bullets.mp4` (set in `finish_s37.sh`). Muse may rename to the hyphenated headline phrase at upload.
- Spoken query in the first 5 s: "Teal improves 1 bullet with 5 free credits" is in the locked hook. Title "Teal Improve CV Bullets: Job Seekers Fix Them in 3 Steps". On-screen phrase in the first 3 s: "Stop listing duties on your CV".
- Final 5 s: spoken + visual watch-next naming "Teal AI Professional Summary for Job Seekers: 6 Steps".
- Description + fictional persona note: `description.txt`. Thumbnail headline: `thumbnail.txt` ("TASKS, NO PROOF", shares no title word).
- Branch: Resume & job-hunting (lead branch, unchanged).

## 7. ASSUMPTIONS (each blocks render until its settle command passes; `machine_gate.sh` runs them)

| # | Assumption | Settle command | Status |
|---|---|---|---|
| A1 | Teal facts verified from public docs (5 free credits + 3 options); "Improve with AI" label + credit display UNVERIFIED, RAN IN THE TOOL: N | grep the verification note for both claims | SETTLED (verified part) + FLAGGED (unverified part stays open until a live Teal sign-in; it does not block the build — no script line contradicts any public doc) |
| A2 | Gemini TTS pcm is s16le 24000 Hz | `grep -qE 's16le\|24000' tests-final/run_v2.sh` | PASS in gate |
| A3 | `build_ass_s37.py` header equals the S17 builder header | diff the header + Style line vs `build_ass_short17_en.py` | PASS in gate |
| A4 | Urbanist.ttf has a weight axis | PIL set_variation_by_axes([600]) | PASS in gate |
| A5 | How `gemini_tts.py` selects key 2 on 429 | `gemini_tts.py --help` (look for --connection) | PASS in gate; tts_s37.sh implements KEY2=1 → --connection custom.gemini2 |
| A6 | `check_antirep_all.py` CLI usage | `check_antirep_all.py --help` | PASS in gate |
| A8 | The hook is classified `command`, not `question` (Gate 7) | run `check_antirep_all.py` on the final script | PASS in gate (exit 0) |
| A9 | `react ^18.3.1` matches the S19-Remotion project | compare with `shorts/19-en-turboscribe-remotion/package.json` | PASS in gate |

## 8. Decisions needed from the Bos (not blockers for the build)

- **D1 (production-brief): live Teal sign-in.** Verify in the app: (a) the "Improve with AI" label on an existing bullet, (b) the suggestion screen (3 options), (c) the 5-free-credits display. Until then RAN IN THE TOOL stays N and the mock stays labelled a recreation. If the live label differs, the button label + one headline word change and the package re-renders.
- **D2 hook text.** The build task quoted the superseded hook ("Stop leaving your CV at the duty list; ..."). This package follows script_en.txt (revised hook, 93). If the Bos meant the old hook, say so — the script, TTS, timeline, subs and gates all re-run.

## 9. QC Panel v2.4a command (executor runs it; the builder does not)

```bash
python3 ~/workspace/youtube-tools/run_qc_panel.py --video short37-en-teal-duty-bullets.mp4 \
  --script script_en.txt --kind short \
  --composition "full-bleed" --ground "pine #0F2E2B" \
  --story "3-step-ledger" --mock-ui "Teal AI bullet generator + evidence audit rail" \
  --hook-shape command --topic "Teal improve CV duty bullets: 3 AI options, evidence audit, unsupported metric removed" \
  --style "pine ground, full-bleed, Teal work-experience editor mock with evidence audit rail" \
  --template-checklist template-checklist.json \
  --seo-title "Teal Improve CV Bullets: Job Seekers Fix Them in 3 Steps" --seo-query "Teal improve CV bullets job seekers" --seo-tool "Teal" --seo-desc description.txt \
  --out qc-panel-report.md
# blank checklist was emitted with: run_qc_panel.py --emit-checklist-template template-checklist.json
# (it is UNFILLED: no render exists yet. The executor fills it from the 1fps frames after download.)
# Do NOT pass --supervl-s35-note: that exception is S35 ONLY.
```

Super VL is MANDATORY. If Panel returns TIDAK LOLOS: fix, re-render, re-Panel. No waiver exists for S37.
