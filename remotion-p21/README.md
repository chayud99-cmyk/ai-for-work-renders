# remotion-p21 — PhysicAI Part 21 (FULL 3D)

"Kenapa Microwave Panaskan Makanan, Bukan Piring? | Part 21" — microwaves /
dielectric heating. A 2.45 GHz wave shakes water molecules in the food
(2.45 billion times a second); the ceramic plate has almost no water, so the
waves pass through it instead of heating it.

- 1080×1920, 24 fps, 20.00 s (480 frames), composition `P21`.
- Full 3D via Three.js (`@remotion/three` + `@react-three/fiber` 8):
  countertop microwave oven (panel-built body with a real cavity, left-hinged
  door with perforated mesh window, right control panel, glass turntable),
  ceramic plate + food mound, spinning water dipoles, amber wave rings,
  steam wisps. RESTAGE (5 Dec, final attempt): the door opens at 2.06 s
  and STAYS open until 18.3 s; the plate NEVER leaves the oven — the
  payoff is steaming food revealed INSIDE on the turntable (the old
  slide-out made the payoff read as a steaming empty box + a cold plate
  on the counter). Waves sweep through the cavity from the back wall,
  steam is white-only gradient planes (no blue halo, peak ~0.55/puff).
- `remotion.config.ts` MUST keep `Config.setChromiumOpenGlRenderer("swangle")`
  — `gl:'angle'` maps to only `--use-gl=angle` and WebGL context creation
  FAILS in headless Chromium (pilot root cause, 2026-12-04).
- Timeline from `public/timeline.json` (faster-whisper words.json anchors).
- Render: GitHub Actions workflow `Remotion long-form render`
  (`remotion-lf.yml`), project=`remotion-p21`, composition=`P21`,
  output_name=`p21`, segments=8. Fallback: `Remotion render`
  (`remotion-s34.yml`) single job.
