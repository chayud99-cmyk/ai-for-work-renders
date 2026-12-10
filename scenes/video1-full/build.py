#!/usr/bin/env python3
"""Video 1 full-render segment hook (runs on the GitHub runner BEFORE render).

Workflow 'Build scene' step runs this with cwd = the scene folder.
Two jobs:
  1. Copy shared vendor assets from scenes/video1-test60-v7/assets/lib/
     (already in the repo checkout) into this scene's assets/lib/.
  2. Read OUTPUT_NAME env var (seg1..seg8) and wrap
     node_modules/.bin/hyperframes so the render gets --start/--end
     for that segment. The workflow itself has no start/end inputs and
     its file cannot be edited by the GitHub App, so the wrapper is how
     a segment range is injected.

Segment map (110s each, 30fps = 3300 frames; total 880s = 26400 frames):
  seg1 0-110, seg2 110-220, seg3 220-330, seg4 330-440,
  seg5 440-550, seg6 550-660, seg7 660-770, seg8 770-880.
Source index.html is the verified v7 source (md5
35d95a2dc3ce9914c8c2baac77ed9640) and is NOT modified here.
"""
import json
import os
import shutil
import sys

SEGMENTS = {
    "seg1": (0, 110),
    "seg2": (110, 220),
    "seg3": (220, 330),
    "seg4": (330, 440),
    "seg5": (440, 550),
    "seg6": (550, 660),
    "seg7": (660, 770),
    "seg8": (770, 880),
}


def main():
    out = os.environ.get("OUTPUT_NAME", "")
    if out not in SEGMENTS:
        print(f"build.py: FATAL OUTPUT_NAME={out!r} is not a segment (seg1..seg8).")
        print("build.py: refusing to render (a full 880s run would exceed the job limit).")
        return 1
    start, end = SEGMENTS[out]
    print(f"build.py: segment {out} -> start={start} end={end}")

    # 1. Copy vendor assets from the v7 scene (already in repo checkout).
    src_lib = os.path.join("..", "video1-test60-v7", "assets", "lib")
    dst_lib = os.path.join("assets", "lib")
    os.makedirs(dst_lib, exist_ok=True)
    copied = []
    for name in sorted(os.listdir(src_lib)):
        s = os.path.join(src_lib, name)
        d = os.path.join(dst_lib, name)
        if os.path.isfile(s):
            shutil.copy2(s, d)
            copied.append(name)
    print(f"build.py: copied assets/lib: {', '.join(copied)}")
    if "three.min.js" not in copied:
        print("build.py: FATAL three.min.js missing after copy")
        return 1

    # 2. Wrap node_modules/.bin/hyperframes to inject --start/--end.
    # build.py runs with cwd = scene dir (scenes/video1-full);
    # node_modules is at the repo root, TWO levels up.
    # The wrapper execs the RENAMED original (bin.real), not a resolved
    # realpath: if the original is a plain file (not a symlink), realpath
    # would point at the wrapper itself and recurse forever.
    bin_path = os.path.join("..", "..", "node_modules", ".bin", "hyperframes")
    bin_abs = os.path.abspath(bin_path)
    if not (os.path.exists(bin_abs) or os.path.islink(bin_abs)):
        print(f"build.py: FATAL hyperframes binary not found at {bin_path}")
        return 1
    backup = bin_abs + ".real"
    if os.path.lexists(backup):
        os.remove(backup)
    os.rename(bin_abs, backup)
    wrapper = f'#!/bin/bash\nexec "{backup}" "$@" --start {start} --end {end}\n'
    with open(bin_abs, "w") as f:
        f.write(wrapper)
    os.chmod(bin_abs, 0o755)
    print(f"build.py: wrapped hyperframes -> {backup} with --start {start} --end {end}")

    with open("segment.json", "w") as f:
        json.dump({"output_name": out, "start": start, "end": end}, f)
    print("build.py: OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
