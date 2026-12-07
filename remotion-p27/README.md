# P27 — Kenapa Saus Tomat Susah Keluar? (PhysicAI Part 27)

FULL 3D Remotion project. Video-only render on GitHub Actions
(workflow `remotion-s34.yml`): project=`remotion-p27`, composition=`P27`,
output_name=`p27`. 1080x1920, 24fps, exactly 23.25 s (558 frames).

## Scene

Ketchup vs milk, tipped the same way: the milk pours at once, the ketchup
holds — until a tap breaks the particle network and the sauce flows (tap
too hard and it gushes). Ketchup bottle (red, wide body + sloping shoulder
+ short neck, model follows reference-ketchup-bottle.jpg — the current
Heinz plastic squeeze bottle, white cap on the table beside it) vs milk
bottle (white cylinder), plate of fries in front of the ketchup bottle,
3D gauge on a stand at the back-left, lavender-grey ground #A89BC0 (fresh
vs Parts 18–26). No images, no Veo, 0 Flow credits. No webfonts — system
sans-serif stack only (DejaVu Sans on the runner), so no binary font files
and no FontGate.

## Beats (all anchors from public/timeline.json, whisper words.json)

- 0–1.82 s hook: both bottles tipped the same way, milk pouring, ketchup
  holding (meniscus bulge at the mouth). "DIBALIK, TETAP DIAM".
- 2.14–5.54 s payoff: finger taps the ketchup bottle base at 3.0 s (pop),
  sauce gushes in a big blob onto the fries. "DIKETUK, LANGSUNG MUNCRAT".
- 5.90–8.88 s explain: bottles reset upright, tip again — milk pours a
  smooth stream, ketchup holds. "SUSU NGALIR, SAUS DIAM".
- 9.08–12.60 s gauge (Rule 16 number event): needle sits below the 45 Pa
  mark, sweeps past 45 as "empat puluh lima pascal" is spoken (ding).
  Big "45 Pa" on screen.
- 12.82–16.66 s network: ghost cutaway inside the ketchup bottle — red
  particle network shatters on the tap (13.1 s, pop), sauce thins and
  flows. "JARINGAN PECAH, SAUS ENCER".
- 16.92–19.42 s gush: hard tap (17.0 s, whoosh), stream becomes a gush,
  blob splats on the fries.
- 19.72–21.22 s transition: bottles back upright (opening pose).
- 21.38–22.74 s CTA: "DIAM atau MUNCRAT?" — camera lands exactly on the
  opening pose at 23.25 s (micro-loop).

## Post-render (production machine, NOT the runner)

`finish_p27_after_render.sh` in
`~/workspace/youtube-tools/physicai-calibration/part27-saus-tomat/`:
mux narration-final.wav (loudnorm −14 LUFS, last word ends 22.74 s) + SFX
from sfx-events.json, burn captions via build_ass_p27.py (Whisper
word-by-word, 3–4 words/chunk, digits, y≈1300, safe zone x=150–930),
then QC 7 langkah + Panel. DO NOT UPLOAD (parent step).

## Numbers (verified, see package doc)

- Yield stress of ketchup ≈ 45 Pa (Panovská et al. 2009, range 25–65 Pa).
- Shear-thinning: at rest ketchup is a soft solid (particle network holds
  it); shear breaks the network, viscosity falls, sauce flows.
- Comparator is MILK, not water (water is quarantined — narration has zero
  token "air").
