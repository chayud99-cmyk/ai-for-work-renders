# ai-for-work-renders

Video rendering on free GitHub Actions runners, so renders move off the
1.5-CPU dev VM. Scenes are HyperFrames compositions (HTML + CSS + GSAP);
the workflow renders one to MP4 and hands it back as a workflow artifact.

## How to render a video

1. Push the scene folder into this repo, e.g. `scenes/my-short/` with
   `index.html` (the composition), `hyperframes.json`, `meta.json`, and
   any assets under `assets/`. GSAP must be reachable as
   `assets/gsap.min.js` — if it is missing, the workflow copies the
   pinned GSAP build in for you. If the scene ships a `build.py` that
   generates `index.html`, the workflow runs it first.
2. Actions tab → **Render video** → **Run workflow** → set:
   - `scene`: the scene folder, e.g. `scenes/my-short`
   - `fps`: `60` (or `30`)
   - `output_name`: the mp4 file name, e.g. `my-short`
3. Wait for the run, then download the artifact named after
   `output_name` — it contains `<output_name>.mp4` plus
   `render-report.txt` (ffprobe output, size, sha256, render seconds).

A push that touches `scenes/**` or the workflow file also renders the
default test scene (`scenes/test`) as a smoke test.

## Free-minutes budget

Private repo on GitHub Free: **2,000 standard Linux minutes/month**
(`ubuntu-latest` = 4 vCPU / 16 GB). A 30-second 1080×1920 60fps scene
renders in ~6–13 minutes on this class of machine; a ~8-minute
long-form is estimated at ~50 minutes. The whole 20-video plan is
roughly 560 render-minutes — about 28% of one month's allowance.
Artifacts are kept 30 days.

## Pinned tool versions

Proven on the dev VM (2026-12-01), pinned exactly — never `latest`:

| Tool | Version | Source |
| --- | --- | --- |
| HyperFrames CLI | 0.10.2 | `hyperframes@0.10.2`, canvas project pin |
| GSAP | 3.15.1 | `gsap@3.15.1`, vendored `assets/gsap.min.js` |
| Node.js | 24 | dev VM runs v24.22.1 |
| Python | 3.12 | dev VM runs 3.12.3, for scene `build.py` scripts |
| Playwright | 1.57.0 | installs Chromium + the system libs it needs |
| ffmpeg | 8.x | `apt install ffmpeg` on the runner |

No secrets, no API keys, no paid services anywhere in this repo.
