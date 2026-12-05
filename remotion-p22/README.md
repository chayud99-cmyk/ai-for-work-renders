# remotion-p22 — PhysicAI Part 22 (FULL 3D)

"Kenapa Soda Menyembur Saat Botolnya Dikocok? | Part 22" — shaken soda /
CO2 under pressure. Sealed soda holds CO2 at ~4 atm (4x room air pressure);
shaking nucleates bubbles everywhere; opening drops the pressure and the
escaping gas carries the soda out with it (Henry's law, William Henry 1803).

- 1080×1920, 24 fps, 22.00 s (528 frames), composition `P22`.
- Full 3D via Three.js (`@remotion/three` + `@react-three/fiber` 8): PET
  soda bottle (lathe profile — radially symmetric, so the silhouette reads
  the same from every camera angle), amber soda with a living surface +
  fresnel-rim CO2 bubbles (inherited from the proven soda-bubble probe v3 +
  living-liquid v3), red screw cap that twists off and flies onto the
  table, spray jet of bubbles + foam from the neck, liquid level drop,
  warm cream kitchen (never a black void).
- `remotion.config.ts` MUST keep `Config.setChromiumOpenGlRenderer("swangle")`
  — `gl:'angle'` maps to only `--use-gl=angle` (Chrome then picks a default
  ANGLE backend that cannot create a context here), while gl:'swangle' maps
  to `--use-gl=angle --use-angle=swiftshader`.
- Timeline from `public/timeline.json` (faster-whisper words.json anchors).
- Render: GitHub Actions workflow `Remotion long-form render`
  (`remotion-lf.yml`), project=`remotion-p22`, composition=`P22`,
  output_name=`p22`, segments=8. Fallback: `Remotion render`
  (`remotion-s34.yml`) single job.
- Duration 22.00 s is the relaxed doctrine (narration ends 21.08 s + 0.92 s
  living tail). Hook narration ends 2.78 s — see the package doc §4 for the
  documented deviation (Fenrir reads this hook in 3.24–3.44 s in 4 takes;
  atempo > 1.0 is forbidden, so the spoken hook cannot hit 2.0 s; the hook
  VISUAL is on screen from frame 0).
