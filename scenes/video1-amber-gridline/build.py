#!/usr/bin/env python3
"""Amber Gridline Video 1 segment hook for GitHub Actions.
Composition is 885s to cover the 884.994s final audio mix.
Segments: seg1-seg7 = 110s each, seg8 = 115s (770-885).
"""
import json, os, sys
from pathlib import Path

SEGMENTS = {
    "seg1": (0, 110), "seg2": (110, 220), "seg3": (220, 330),
    "seg4": (330, 440), "seg5": (440, 550), "seg6": (550, 660),
    "seg7": (660, 770), "seg8": (770, 885),
}

def main():
    out = os.environ.get("OUTPUT_NAME", "")
    if out not in SEGMENTS:
        print(f"build.py: FATAL OUTPUT_NAME={out!r} is not seg1..seg8")
        return 1
    here = Path(__file__).resolve().parent
    photos = sorted((here / "assets" / "photos").glob("*.jpg"))
    if len(photos) < 5:
        print(f"build.py: FATAL only {len(photos)} photos vendored")
        return 1
    if not (here / "assets" / "gsap.min.js").exists():
        print("build.py: FATAL assets/gsap.min.js missing")
        return 1
    start, end = SEGMENTS[out]
    bin_path = os.path.join("..", "..", "node_modules", ".bin", "hyperframes")
    bin_abs = os.path.abspath(bin_path)
    if not (os.path.exists(bin_abs) or os.path.islink(bin_abs)):
        print(f"build.py: FATAL hyperframes binary not found at {bin_path}")
        return 1
    backup = bin_abs + ".real"
    if os.path.lexists(backup):
        os.remove(backup)
    os.rename(bin_abs, backup)
    with open(bin_abs, "w") as f:
        f.write(f'#!/bin/bash\nexec "{backup}" "$@" --start {start} --end {end}\n')
    os.chmod(bin_abs, 0o755)
    with open("segment.json", "w") as f:
        json.dump({"output_name": out, "start": start, "end": end}, f)
    print(f"build.py: OK {out} {start}-{end}, {len(photos)} photos")
    return 0

if __name__ == "__main__":
    sys.exit(main())
