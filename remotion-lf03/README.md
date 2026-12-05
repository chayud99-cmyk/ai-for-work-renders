# remotion-lf03 — PhysicAI Long-Form 03 (FULL 3D)

"Kenapa Langit Makin Gelap Kalau Kamu Naik?" — the sky darkens with
altitude until black in space: pressure falls with altitude (barometric
law, scale height 8,5 km, halving every 5,5 km) and fewer air molecules
mean less scattered blue light. Everest 8.849 m: pressure one third,
sky dark blue-violet. 11 km: 22%, -56,5 C. 19 km: Armstrong limit,
body fluids boil at 37 C. 30 km: 1%, 99% of the air below. 39 km:
Baumgartner 2012, 1.357 km/jam, Mach 1,25. 100 km: Karman line.
400 km: ISS, black sky full of stars.

- 1920x1080, 24 fps, 469.208 s (~7:50, 11261 frames), composition `LF03`.
- Full 3D via Three.js (`@remotion/three` + `@react-three/fiber` 8):
  sky dome ramp (bright blue to black), Sun disc, Earth with continents,
  atmosphere shell, molecule fields thinning with altitude, pressure
  column with climbing marker, Everest snow ridge, commercial airplane,
  rocket + Karman ring, ISS, falling figure + parachute.
  8 scenes SC-01–SC-08 selected by timeline anchors.
- `remotion.config.ts` MUST keep `Config.setChromiumOpenGlRenderer("swangle")`
  — `gl:'angle'` maps to only `--use-gl=angle` and WebGL context creation
  FAILS in headless Chromium (pilot root cause, 2026-12-04).
- Timeline from `public/timeline.json` (faster-whisper words.json anchors).
  Composition durationInFrames MUST equal round(duration_s * fps) = 11261.
- Render: GitHub Actions workflow `Remotion long-form render`
  (`remotion-lf.yml`), project=`remotion-lf03`, composition=`LF03`,
  output_name=`lf03`, segments=12. Fallback: `Remotion render`
  (`remotion-s34.yml`) single job.
- Honesty: atmosphere thickness, molecule size and beam lengths are drawn
  NOT to scale (disclosed in the description); altitudes, pressures and
  speeds on screen are the verified numbers from the package.
- Anti-rep gate vs LF01/LF02 PASSED (Jaccard 0.158 / 0.180, LCS 4).
