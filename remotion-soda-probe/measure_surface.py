#!/usr/bin/env python3
"""Measure surface-disc vs liquid-body mean RGB on a full-res 1080x1920 still.

Usage: measure_surface.py <still.png>
Regions (full-res):
  disc: x 420-660, y 585-650  (whole surface ellipse)
  body: x 420-660, y 900-940  (liquid just below the surface — fairest match)
Also reports the palest 10px strip inside the disc (the far rim is the
brightest zone and drives the "hole" read).
Gate: disc mean within ~20/channel of body, palest strip G/B within ~30.
"""
import sys
import numpy as np
from PIL import Image


def strip_means(a):
    out = []
    for y0 in range(580, 660, 10):
        s = a[y0:y0 + 10, 420:660].reshape(-1, 3).mean(axis=0)
        out.append((y0, s))
    return out


def main():
    img = Image.open(sys.argv[1]).convert("RGB")
    a = np.asarray(img).astype(np.float32)
    disc = a[585:650, 420:660].reshape(-1, 3).mean(axis=0)
    body = a[900:940, 420:660].reshape(-1, 3).mean(axis=0)
    strips = strip_means(a)
    palest = max(strips, key=lambda t: t[1][1] + t[1][2])
    print(f"disc mean RGB: {disc[0]:.0f}/{disc[1]:.0f}/{disc[2]:.0f}")
    print(f"body mean RGB: {body[0]:.0f}/{body[1]:.0f}/{body[2]:.0f}")
    print(f"disc-body delta: {disc[0]-body[0]:+.0f}/{disc[1]-body[1]:+.0f}/{disc[2]-body[2]:+.0f}")
    print(f"palest strip y {palest[0]}-{palest[0]+10}: {palest[1][0]:.0f}/{palest[1][1]:.0f}/{palest[1][2]:.0f} "
          f"(G delta vs body {palest[1][1]-body[1]:+.0f}, B delta {palest[1][2]-body[2]:+.0f})")
    ok = (abs(disc[0]-body[0]) <= 20 and abs(disc[1]-body[1]) <= 20
          and abs(disc[2]-body[2]) <= 20
          and abs(palest[1][1]-body[1]) <= 30 and abs(palest[1][2]-body[2]) <= 30)
    print("AMBER-FAMILY:", "PASS" if ok else "FAIL")


if __name__ == "__main__":
    main()
