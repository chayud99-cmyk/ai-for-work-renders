// Opacity / count helpers only. ZERO JITTER (Bos 2026-12-02): content never changes position,
// entrances are opacity or in-place clip reveals, never a scale pop on chart/table/mock content.
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ramp = (t: number, t0: number, d: number) => (d <= 0 ? (t >= t0 ? 1 : 0) : clamp((t - t0) / d));
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
// visible between t0 and t1, fading both edges over fd seconds
export const win = (t: number, t0: number, t1: number, fd = 0.15) => ramp(t, t0, fd) * (1 - ramp(t, t1, fd));
export const countTo = (t: number, t0: number, t1: number, from: number, to: number) =>
  from + (to - from) * easeOut(ramp(t, t0, Math.max(0.05, t1 - t0)));
// opacity-only sawtooth pulse (S29 run 8 style): small movement every second, no positional motion
export const pulse = (t: number, period = 2.7, lo = 0.86) => lo + (1 - lo) * ((t % period) / period);
