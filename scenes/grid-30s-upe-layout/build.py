#!/usr/bin/env python3
"""grid-30s-upe-layout: pure DOM+SVG scene, no vendor assets to copy.
GSAP is already vendored at assets/gsap.min.js. Nothing to build."""
import sys


def main():
    print("build.py: OK (no assets to copy)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
