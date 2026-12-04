// DESIGN.md tokens only (bible file 01). No invented colours.
// S36 ground is oxide #8C3B2F (rotation vs S35 info blue, S34 cream, S30 dark).
// White on oxide measures ~7.6:1 (oxide relative luminance ~0.089), so headlines
// on the oxide ground are white. Ink text never sits on oxide (fails).
export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const C = {
  bg: "#8C3B2F",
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
  success: "#0E7C5B",
  danger: "#E4572E",
  dangerText: "#B23A1C",
  info: "#2563EB",
  onOxide: "#FFFFFF",
} as const;

export const FONT_U = "Urbanist, sans-serif";
export const FONT_M = "'DM Mono', monospace";
