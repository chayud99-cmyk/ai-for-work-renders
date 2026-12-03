// centered-panel on 1080x1920 (rotation vs S34 split-screen-horizontal).
// Top: headline. Middle: the Jobscan match-report mock (centered panel).
// Bottom: the tailored-copy rail (Master CV + Tailored copy v2, side by side).
// Safe zone x=150..930. Nothing in the top 150px or below y=1380 (subtitle band 1400-1500 is burned by ffmpeg).
export const L = {
  headY: 170,
  panel: { x: 150, y: 480, w: 780, h: 520 },
  rail: { x: 150, y: 1040, w: 780, h: 340 },
  railCardW: 360,
  railGap: 60,
  titleBar: 52,
};
export const BODY_H = L.panel.h - L.titleBar; // 468
