# remotion-lf02 — PhysicAI Long-Form 02 (FULL 3D)

"Kenapa Langit Biru? Hamburan Cahaya Dijelaskan" — Rayleigh scattering.
Blue light scatters ~5.9× more than red (S ∝ 1/λ⁴, Rayleigh 1871);
sunset light travels ~38× more air, so the blue is scattered away and
the Sun looks red. Mars' sky is butterscotch by day, blue at sunset.

- 1920×1080, 24 fps, 338.875 s (~5:39, 8133 frames), composition `LF02`.
- Full 3D via Three.js (`@remotion/three` + `@react-three/fiber` 8):
  sky dome, Sun disc, Earth with continents, atmosphere shell, scattering
  molecules, light beams, sunset sky, Mars with blue sunset halo.
  8 scenes SC-01–SC-08 selected by timeline anchors.
- `remotion.config.ts` MUST keep `Config.setChromiumOpenGlRenderer("swangle")`
  — `gl:'angle'` maps to only `--use-gl=angle` and WebGL context creation
  FAILS in headless Chromium (pilot root cause, 2026-12-04).
- Timeline from `public/timeline.json` (faster-whisper words.json anchors).
  Composition durationInFrames MUST equal round(duration_s * fps) = 8133.
- Render: GitHub Actions workflow `Remotion long-form render`
  (`remotion-lf.yml`), project=`remotion-lf02`, composition=`LF02`,
  output_name=`lf02`, segments=8. Fallback: `Remotion render`
  (`remotion-s34.yml`) single job.
- Honesty: atmosphere thickness, molecule size and beam lengths are drawn
  NOT to scale (disclosed in the description); 5.9× is the scattering
  ratio only; 38× is air path, not distance to the Sun.
- Anti-rep gate vs LF01 waived one-time by the Bos 13:43 WIB 5 Dec 2026
  (LCS 22 is the standard channel closer; Jaccard 0.213–0.238 is structural
  Indonesian number/physics vocabulary; threshold 0.20 was calibrated on
  English AI For Work scripts). Documented in the QC report + ledger.
