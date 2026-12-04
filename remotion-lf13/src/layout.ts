// Diagonal two-plane stage on 1920x1080 (LF13 difference-first axis vs LF12 full-bleed).
// Left plane (survey: generic summary + audit matrix) sits HIGHER (y270);
// right plane (Teal mock) sits LOWER (y300), the diagonal. A 64px gap between
// the planes (left ends x=896, right starts x=960) is the cursor PARK.
// Top: headline (left) + chapter tag (right). Bottom: disclaimer strip at y=906.
// Subtitle band y~950-1030 is burned by ffmpeg: NOTHING enters y>=930 except the subtitle itself.
export const L = {
  headX: 96,
  headY: 48,
  headW: 1160,
  tagX: 1296,
  tagY: 60,
  left: { x: 96, y: 270, w: 800, h: 600, rot: -1.2 },
  right: { x: 960, y: 300, w: 864, h: 600, rot: 1 },
  titleBar: 56,
  disclY: 906,
};
export const BODY_H = L.left.h - L.titleBar; // 544
