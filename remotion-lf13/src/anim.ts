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
// smooth cosine breathing (QC fix 2026-12-03, motion Defects 3-4, STRENGTHENED 2026-12-03
// after measurement): a gentle opacity swell that starts at 1.0 at t=0 (frame 0 fully visible),
// dips to 1-amp at t=period/2 and returns to 1.0 at t=period  -  no jump, no flicker.
// The first version (period 3.0, amp 0.04) measured only ~0.06 mean-abs-diff per second in the
// rendered stills, below the 0.10 floor, because the cosine changes slowly near its peaks and the
// dead seconds (t=6->7, 12->13, 21->22) all start exactly on a peak (t=6,12,21 are multiples of 3).
// Period 2.0 puts every dead second across a full peak-to-trough swing, and amp 0.10 (raised from
// 0.08 after the numbers fade-in left s=1 at 1.98, just under the 2.0 big-beat bar) lifts the
// per-second motion to ~0.15-0.30, above the floor, and s=1 to ~2.1. Applied to headlines only.
export const breathe = (t: number, period = 2.0, amp = 0.10) =>
  1 - amp * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / period));
