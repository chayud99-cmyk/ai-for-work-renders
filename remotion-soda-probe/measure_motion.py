#!/usr/bin/env python3
"""Measure whether the living liquid surface actually moves in the clip.

Usage: measure_motion.py <frame1.png> <frame2.png> ... [--surface x0 y0 x1 y1]
  --surface: pixel box of the surface/meniscus band (full-res 1080x1920).
  --static:  pixel box of a region that should NOT move (wall) for the noise floor.

Outputs:
  - mean abs diff (0-255) in the surface band between consecutive frames
  - same for the static control region (noise floor)
  - meniscus top-edge y at a fixed column (left rim) per frame + range
The surface PASS bar: surface-band diff clearly above the static noise floor
AND the meniscus edge range >= 4 px at full res.
"""
import sys
import numpy as np
from PIL import Image


def load(p):
    return np.asarray(Image.open(p).convert("RGB")).astype(np.float32)


def parse_argv(argv):
    """Frame paths + --surface/--static boxes. The old one-liner kept the
    option NUMBERS in the frame list (FileNotFoundError); walk argv and
    skip each option together with its 4 values."""
    frames, surf, static = [], None, None
    i = 1
    while i < len(argv):
        if argv[i] == "--surface":
            surf = tuple(int(v) for v in argv[i + 1:i + 5])
            i += 5
        elif argv[i] == "--static":
            static = tuple(int(v) for v in argv[i + 1:i + 5])
            i += 5
        elif argv[i].startswith("--"):
            i += 1
        else:
            frames.append(argv[i])
            i += 1
    return frames, surf, static


def main():
    frame_paths, surf, static = parse_argv(sys.argv)
    frames = [load(p) for p in frame_paths]
    print(f"frames: {len(frames)}  shape: {frames[0].shape}")
    if surf:
        x0, y0, x1, y1 = surf
        print("surface band:", surf)
        for a, b in zip(frames, frames[1:]):
            d = np.abs(a[y0:y1, x0:x1] - b[y0:y1, x0:x1]).mean()
            print(f"  surface mean|diff| vs next: {d:.2f}")
    if static:
        x0, y0, x1, y1 = static
        print("static control:", static)
        for a, b in zip(frames, frames[1:]):
            d = np.abs(a[y0:y1, x0:x1] - b[y0:y1, x0:x1]).mean()
            print(f"  static mean|diff| vs next: {d:.2f}")
    # meniscus top edge: at a fixed column, find the first row (top-down)
    # whose pixel is orange (liquid) inside the surface band rows.
    if surf:
        x0, y0, x1, y1 = surf
        col = x0 + (x1 - x0) // 4  # left-quarter column of the band
        print(f"meniscus edge at column x={col}:")
        for idx, f in enumerate(frames):
            colpx = f[y0:y1, col]
            # liquid orange: R high, G mid, B low
            is_liq = (colpx[:, 0] > 150) & (colpx[:, 1] > 90) & (colpx[:, 1] < 200) & (colpx[:, 2] < 120)
            hits = np.where(is_liq)[0]
            edge = (y0 + int(hits[0])) if len(hits) else -1
            print(f"  frame {idx}: top liquid edge y={edge}")
        edges = []
        for f in frames:
            colpx = f[y0:y1, col]
            is_liq = (colpx[:, 0] > 150) & (colpx[:, 1] > 90) & (colpx[:, 1] < 200) & (colpx[:, 2] < 120)
            hits = np.where(is_liq)[0]
            edges.append(y0 + int(hits[0]) if len(hits) else -1)
        good = [e for e in edges if e >= 0]
        if len(good) >= 2:
            print(f"  meniscus edge range: {max(good) - min(good)} px (min {min(good)}, max {max(good)})")


if __name__ == "__main__":
    main()
