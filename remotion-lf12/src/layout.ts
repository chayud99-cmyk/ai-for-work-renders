// full-bleed landscape on 1920x1080 (rotation vs S35 centered-panel 9:16).
// Top: headline (left) + chapter tag (right). Middle: the Jobscan match-report mock
// (left panel) + the tailored-copy rail (right, two stacked cards).
// Bottom: disclaimer strip at y=906. Subtitle band y~950-1030 is burned by ffmpeg:
// NOTHING enters y>=930 except the subtitle itself.
export const L = {
  headX: 96,
  headY: 52,
  headW: 1160,
  tagX: 1296,
  tagY: 64,
  panel: { x: 96, y: 270, w: 1152, h: 620 },
  rail: { x: 1296, y: 270, w: 528, h: 620 },
  railCardW: 528,
  railGap: 40,
  railCardH: 290,
  titleBar: 56,
  disclY: 906,
};
export const BODY_H = L.panel.h - L.titleBar; // 564
