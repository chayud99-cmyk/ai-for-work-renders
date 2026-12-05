# remotion-p23 — PhysicAI Part 23 (FULL 3D)

"Kenapa Api Lilin Biru di Bawah, Kuning di Atas? | Part 23" — candle flame
zones. The blue base is complete combustion (hottest point ~1.400 °C);
the yellow top is glowing soot from incomplete combustion. Verified:
Wikipedia "Candle" + ACS inChemistry "Shining a Light on Candles" +
biologyinsights (luminous zone 800-1.200 °C, hottest ~1.400 °C).

- 1080×1920, 24 fps, 22.50 s (540 frames), composition `P23`.
- Full 3D via Three.js (`@remotion/three` + `@react-three/fiber` 8):
  cream pillar candle on a ceramic saucer (wooden table, sage plaster
  wall, matchbox prop), teardrop flame with a blue cone at the base +
  dark inner zone + rising glowing soot dots + drifting oxygen dots,
  flickering flame light. No character: the physics object carries it.
- Narration 48 words, Fenrir take 3, gap-cut build, atempo 1.0 everywhere.
  PACE GATE PASS: head 0-5 s 2.40 w/s, worst 5-word window 2.87 w/s.
  Duration follows the explanation (relaxed doctrine): number ends 16.50 s.
- `remotion.config.ts` MUST keep `Config.setChromiumOpenGlRenderer("swangle")`
  — `gl:'angle'` maps to only `--use-gl=angle` and WebGL context creation
  FAILS in headless Chromium (pilot root cause, 2026-12-04).
- Timeline from `public/timeline.json` (faster-whisper words.json anchors).
- Render: GitHub Actions workflow `Remotion long-form render`
  (`remotion-lf.yml`), project=`remotion-p23`, composition=`P23`,
  output_name=`p23`, segments=8. Fallback: `Remotion render`
  (`remotion-s34.yml`) single job.
