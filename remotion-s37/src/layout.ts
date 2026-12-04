// full-bleed on 1080x1920 (rotation vs S35 centered-panel).
// Top: headline. Middle: the 3-step ledger strip. Bottom: the Teal editor mock,
// a full-bleed sheet (x 0..1080) whose critical content stays inside the safe zone
// x=150..930. Nothing in the top 150px or below y=1380 (subtitle band 1400-1500 is burned by ffmpeg).
// FIX LOOP #1 continued (2026-12-04, H1 frame-0 redesign, parent decision joint with S36):
// the sheet starts at y=900, not 600 - the bright mass sits LOWER-MIDDLE (900-1380),
// Hamming 16 vs S35 / 30 vs S30 / 39 vs S34 / 18 vs S36-new at t=1s (simulated on the
// real render-#1 frame, gate method). The sheet body is 428px, so every layer is reflowed
// to fit 52..480 panel-relative: compressed JobBlock, inline button row, 62px suggestion
// cards, one-line audit rail rows, inline credit row. The final layer drops the "Before"
// recap block (it needs ~75px and only ~30px remain - the hook layer already shows the
// duty bullet, so nothing narrated is lost).
export const L = {
  headY: 150,
  ledger: { x: 150, y: 480, w: 780, h: 90 },
  panel: { x: 0, y: 900, w: 1080, h: 480 },
  titleBar: 52,
};
export const BODY_H = L.panel.h - L.titleBar; // 428
// Panel body is panel-relative (below the 52px title bar); inner content x=150..930.
export const SAFE_X = 150;
export const SAFE_W = 780;
