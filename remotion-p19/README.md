# remotion-p19 — PhysicAI Part 19 (FULL 3D)

"Kenapa Koin Tenggelam tapi Kapal Baja Mengapung? | Part 19" — buoyancy /
Archimedes. A steel coin sinks (solid steel 7,850 kg/m³ = 7.85× water);
a steel ship floats (hollow hull encloses air, average density < water).

- 1080×1920, 24 fps, 20.00 s (480 frames), composition `P19`.
- Full 3D via Three.js (`@remotion/three` + `@react-three/fiber` 8):
  glass water tank, sinking steel coin, floating hollow steel ship,
  bubbles, splash ripple, water-level rise on displacement.
- `remotion.config.ts` MUST keep `Config.setChromiumOpenGlRenderer("swangle")`
  — `gl:'angle'` maps to only `--use-gl=angle` and WebGL context creation
  FAILS in headless Chromium (pilot root cause, 2026-12-04).
- Timeline from `public/timeline.json` (faster-whisper words.json anchors).
- Render: GitHub Actions workflow `Remotion long-form render`
  (`remotion-lf.yml`), project=`remotion-p19`, composition=`P19`,
  output_name=`p19`, segments=8. Fallback: `Remotion render`
  (`remotion-s34.yml`) single job.
