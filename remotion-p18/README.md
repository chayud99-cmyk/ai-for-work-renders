# P18 — Kenapa Bola Panas Nyangkut di Cincin? (PhysicAI Part 18)

Flat 2D cartoon Remotion project. Video-only render on GitHub Actions
(workflow `remotion-s34.yml`): project=`remotion-p18`, composition=`P18`,
output_name=`p18`. 1080x1920, 24fps, exactly 20.00 s (480 frames).

## Scene

's Gravesande ball + ring: the same brass ball, the same ring — cold it drops
through, hot it sticks. Ball (brass #D9A441, hot overlay #E07840) + steel ring
on a stand + table, pale teal ground #D9EFE8 (fresh vs Parts 9–17). No images,
no Veo, 0 Flow credits. No webfonts — system sans-serif stack only
(DejaVu Sans on the runner), so no binary font files and no FontGate.

## Beats (all anchors from public/timeline.json, whisper words.json)

- 0–2 s hook: ball above ring, "BOLA KUNINGAN" label.
- 2.44–3.78 s payoff: cold ball drops through the ring onto the table (pop).
- 4.22–5.52 s: ball resets hot, drops, STICKS on the ring (ding).
- 7.46–13.64 s explanation: dashed expansion outline + pills "19×10⁻⁶ /°C",
  "38 mm", "+0,07 mm" (each timed to its spoken word).
- 14.1–16.54 s: "PAS · TANPA CELAH" pill.
- 16.88–18.0 s: cool again, ball drops through (pop). 18.38 s CTA pill
  "MUAI atau TETAP?" Ball fades back to the top = opening pose (micro-loop).

## Post-render (production machine, NOT the runner)

`finish_p18_after_render.sh` in
`~/workspace/youtube-tools/physicai-calibration/part18-brass-ball/`:
mux narration-final.wav (loudnorm −14 LUFS, last word ends 19.28 s) + SFX
from sfx-events.json, burn captions via build_ass_p18.py (Whisper
word-by-word, 3–4 words/chunk, digits, y≈1300, safe zone x=150–930),
then QC 7 langkah + Panel. DO NOT UPLOAD (parent step).

## Numbers (verified, see package doc)

- α brass = 19×10⁻⁶ /°C (Douglas College Physics 1104 / OpenStax table,
  MIT OCW Lecture 32, Simple Wikipedia; re-confirmed by web search 2026-12-03).
- 's Gravesande: ring just big enough at equal temperature; heated ball no
  longer fits; cooled ball fits again (Wikipedia, Willem 's Gravesande).
  Original ball diameter 1.5 in (38.1 mm).
- Calculation (not a measurement): ΔL = 19×10⁻⁶ × 38 mm × 100 °C ≈ 0.07 mm.
