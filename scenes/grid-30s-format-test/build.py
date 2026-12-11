#!/usr/bin/env python3
"""Grid 30s format test: copy shared vendor assets before render.

Workflow 'Build scene' step runs this with cwd = the scene folder.
Copies vendor assets from scenes/video1-test60-v7/assets/lib/
(already in the repo checkout) into this scene's assets/lib/.
The composition data-duration is 30s, so no --start/--end wrapper needed.
"""
import os
import shutil
import sys


def main():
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
    print("build.py: OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
