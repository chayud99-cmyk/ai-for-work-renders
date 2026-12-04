// split-screen-vertical on 1080x1920 (rotation vs S34 split-screen-horizontal,
// S35 centered-panel, S30 grid-full-bleed).
// Top: headline. Upper half: Maya's CV + recruiter-skim timer (the problem).
// Lower half: the Teal Resume Builder mock (the fix). The two halves never overlap.
// Safe zone x=150..930. Nothing in the top 150px or below y=1380 (subtitle band
// 1400-1500 is burned by ffmpeg).
export const L = {
  headY: 170,
  upper: { x: 150, y: 460, w: 780, h: 460 },
  lower: { x: 150, y: 980, w: 780, h: 400 },
  titleBar: 52,
};
export const UPPER_BODY_H = L.upper.h - L.titleBar; // 408
export const LOWER_BODY_H = L.lower.h - L.titleBar; // 348
