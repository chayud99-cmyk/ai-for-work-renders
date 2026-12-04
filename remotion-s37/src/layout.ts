// full-bleed on 1080x1920 (rotation vs S35 centered-panel).
// Top: headline. Middle: the 3-step ledger strip. Bottom: the Teal editor mock,
// a full-bleed sheet (x 0..1080) whose critical content stays inside the safe zone
// x=150..930. Nothing in the top 150px or below y=1380 (subtitle band 1400-1500 is burned by ffmpeg).
export const L = {
  headY: 150,
  ledger: { x: 150, y: 480, w: 780, h: 90 },
  panel: { x: 0, y: 600, w: 1080, h: 780 },
  titleBar: 52,
};
export const BODY_H = L.panel.h - L.titleBar; // 728
// Panel body is panel-relative (below the 52px title bar); inner content x=150..930.
export const SAFE_X = 150;
export const SAFE_W = 780;
