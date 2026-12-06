# remotion-p24 — PhysicAI Part 24 (FULL 3D)

"Kenapa Cermin Balik Kiri-Kanan, Bukan Atas-Bawah? | Part 24" — a flat
mirror reverses front-to-back only, never left-right or up-down. Verified:
OpenStax University Physics Vol 3 §2.1 (law of reflection, image distance
= object distance) + WTAMU / Christopher Baird 2013 (mirrors flip front
to back) + Cambridge Core Philosophy (reversal only in the front-back
dimension).

- 1080×1920, 24 fps, 22.50 s (540 frames), composition `P24`.
- Full 3D via Three.js (`@remotion/three` + `@react-three/fiber` 8):
  wall mirror in a dark-wood frame (glass semi-transparent, reflection =
  a real z-mirrored duplicate clipped to the mirror rect), a "KIRI" table
  card printed on its front face only (canvas texture, tilted -0.45 rad
  so the mirror shows the print laterally reversed — a solid block letter
  would read the SAME in the mirror and was rejected in fix loop #2),
  an extruded orange arrow (up = up preserved, into the mirror = out of
  the mirror), and a 30-degree ray diagram with a travelling light dot.
  No character: the physics object carries it.
- Narration 47 words, Fenrir take 3 (key 2 — key 1 hit 429), gap-cut
  build, atempo 1.0 everywhere, 4 inserted pace pauses.
  PACE GATE PASS: head 0-5 s 2.20 w/s, worst 5-word window 2.98 w/s.
  Duration follows the explanation (relaxed doctrine).
- `remotion.config.ts` MUST keep `Config.setChromiumOpenGlRenderer("swangle")`
  — `gl:'angle'` maps to only `--use-gl=angle` and WebGL context creation
  FAILS in headless Chromium (pilot root cause, 2026-12-04).
- Timeline from `public/timeline.json` (faster-whisper words.json anchors).
- Render: GitHub Actions workflow `Remotion render`
  (`remotion-s34.yml`), project=`remotion-p24`, composition=`P24`,
  output_name=`p24`, segments=8.
