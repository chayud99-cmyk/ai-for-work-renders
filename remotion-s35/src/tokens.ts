// DESIGN.md tokens only (bible file 01). No invented colours.
// S35 ground is info blue #2563EB (rotation vs S34 cream). Blue never carries
// ink text (2.87:1 fail) - headlines on the blue ground are onInfo white (5.17:1).
export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const C = {
  bg: "#2563EB",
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
  onInfo: "#FFFFFF",
} as const;

export const FONT_U = "Urbanist, sans-serif";
export const FONT_M = "'DM Mono', monospace";
