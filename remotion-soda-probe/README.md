# Soda bubble realism probe (PhysicAI Part 22 visual proof)

5-second visual-only probe: CO2 bubbles rising in a glass of soda on a wooden
table, warm kitchen background. 1080x1920, 24fps, 120 frames, no audio.

**Shipped technique: fresnel-rim shader bubbles** (custom ShaderMaterial:
fresnel rim + in-shader specular lobe, mostly transparent centre). Transmission
bubbles (MeshPhysicalMaterial, ior 1.33) were tried first and work at full res,
but at 360px phone scale they nearly vanish — the glass reads as plain amber
liquid. Fresnel bubbles stay crisp and readable at 360px, which is the scale
that matters (76.5% of PhysicAI views are mobile). Evidence stills in
`~/workspace/youtube-tools/physicai-calibration/soda-bubble-probe/`.

Bubbles: 5 nucleation streams (4 bottom + 1 lower wall), ~60 bubbles, accelerating
rise (buoyancy, u^1.6), growth with height, wobble, continuous respawn; foam
cluster bobbing at the liquid surface; meniscus ring at the liquid edge.

Bugs fixed while building (see probe README for the full write-up):
1. Transmissive glass writes depth by default — the liquid, surface, and
   bubbles behind the front wall failed the depth test and rendered invisible
   (v1). Fix: `depthWrite: false` on all transparent materials + explicit
   `renderOrder` (liquid 1, bubbles 2, foam 3, surface/meniscus 4).
2. Camera too close for 9:16 — glass filled the whole frame width. Fix: camera
   z 6.5 -> 8.2.
3. TS2367: tsc narrows a `const` literal, so `BUBBLE_TECH === "transmission"`
   errors after flipping the switch. Fix: record lookup instead of comparison.
