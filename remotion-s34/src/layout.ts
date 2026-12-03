// split-screen-horizontal on 1080x1920. Top half: headline + Jobscan scanner. Bottom half: CV + parse order.
// Safe zone x=150..930. Nothing in the top 150px or below y=1380 (subtitle band 1400-1500 is burned by ffmpeg).
export const L = {
  headY: 170,
  panel: { x: 150, y: 480, w: 780, h: 440 },
  sheet: { x: 150, y: 965, w: 340, h: 410 },
  parse: { x: 520, y: 965, w: 410, h: 410 },
  titleBar: 52,
};
export const BODY_H = L.panel.h - L.titleBar; // 388
