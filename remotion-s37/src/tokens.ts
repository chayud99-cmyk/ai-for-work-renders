// DESIGN.md tokens only (bible file 01). No invented colours.
// S37 ground is pine #0F2E2B (rotation vs S35 info blue). Pine is a dark ground:
// headlines on it are white (like onDark on the dark ground, ~15:1); the ochre accent
// reads ~8:1 on it. Pine never carries ink text.
export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const C = {
  bg: "#0F2E2B",
  surface: "#FFFDF8",
  ochre: "#E3A72F",
  ink: "#1E2A26",
  muted: "#6B6257",
  inkDim: "#5C5648",
  lineSoft: "#EFE7D3",
  lineStrong: "#D8CDB2",
  track: "#EDE3CC",
  dark: "#1A1712",
  onDark: "#FFF6E8",
  darkMuted: "#A2A298",
  pineMuted: "#9DB8B0",
  success: "#0E7C5B",
  danger: "#E4572E",
  dangerText: "#B23A1C",
  info: "#2563EB",
  onInfo: "#FFFFFF",
} as const;

export const FONT_U = "Urbanist, sans-serif";
export const FONT_M = "'DM Mono', monospace";
