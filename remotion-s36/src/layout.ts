// split-screen-vertical on 1080x1920 (rotation vs S34 split-screen-horizontal,
// S35 centered-panel, S30 grid-full-bleed).
// FIX LOOP #2 (2026-12-04, H1 frame-0 redesign): the opening geometry is
// REORDERED vs render #8. Old: headline top, CV+timer upper (460-920), Teal
// mock lower (980-1380). That luminance skeleton was identical to S35
// (frame-0 aHash Hamming 0 vs S35 at t=0 and t=1, 8x8 and 16x16).
// New: Teal mock ON TOP (150-550), hook headline IN THE MIDDLE (600-890),
// CV + recruiter-skim timer at the BOTTOM (920-1380). The headline is
// sandwiched by two visual proofs of "no target title": the Teal mock above
// shows the empty Target Titles field, the CV below shows the blank title
// space + ROLE UNCLEAR. Pixel surgery on the real render-#8 t=1 frame
// (bands moved, hash recomputed with the gate's own method) measures the new
// frame 0 at Hamming 18 vs S35, 53 vs S34, 19 vs S33 (bar: >=12).
// Nothing else changes: same panel sizes, same mocks, same anchors, same
// script/hook/title. Composition family, ground and story shape unchanged.
// Safe zone x=150..930. Nothing in the top 150px (Teal top = 150, the
// boundary) or below y=1380 (subtitle band 1400-1500 is burned by ffmpeg).
export const L = {
  headY: 600,
  upper: { x: 150, y: 920, w: 780, h: 460 },
  lower: { x: 150, y: 150, w: 780, h: 400 },
  titleBar: 52,
};
export const UPPER_BODY_H = L.upper.h - L.titleBar; // 408
export const LOWER_BODY_H = L.lower.h - L.titleBar; // 348
