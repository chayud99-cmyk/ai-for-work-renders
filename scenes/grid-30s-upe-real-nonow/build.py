#!/usr/bin/env python3
"""grid-30s-upe-real-nonow: DOM scene + vendored real photos.
GSAP is vendored at assets/gsap.min.js; photos are vendored at
assets/photos/*.jpg (Wikimedia Commons, PD/CC-BY — see PHOTOS.md).
Nothing to build; this file only verifies the vendored assets exist.
"""
import sys
from pathlib import Path

PHOTOS = ["b1-venice.jpg", "b2-i405.jpg", "b3-iss-nyc.jpg",
          "b4-interchange.jpg", "b5-amsterdam.jpg"]


def main():
    here = Path(__file__).resolve().parent
    missing = [p for p in PHOTOS if not (here / "assets" / "photos" / p).exists()]
    if missing:
        print(f"build.py: MISSING photos: {missing}")
        return 1
    if not (here / "assets" / "gsap.min.js").exists():
        print("build.py: MISSING assets/gsap.min.js")
        return 1
    print("build.py: OK (gsap + 5 photos vendored)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
