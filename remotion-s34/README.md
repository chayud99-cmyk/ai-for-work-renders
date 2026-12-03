# remotion-s34 — Short S34 (Jobscan ATS CV Format)

Remotion 4.0.481 project, video-only render. The runner renders the video;
the VM muxes narration + SFX + burns subtitles (finish_s34.sh) and runs QC.

- Composition: `S34`, 1080x1920, 30fps, 1239 frames (41.3s)
- Voice: Fenrir-EN (muxed on the VM, not in this folder)
- Fonts: `public/fonts/` (Urbanist + DM Mono, OFL) — uploaded via web UI
  because the GitHub App cannot push binary files through push_one.py
- `public/timeline.json`: measured Whisper timing (single timing source)

## Render on GitHub Actions

Actions tab → **Remotion render** → Run workflow → project `remotion-s34`,
composition `S34`, output `s34`. Download the `s34` artifact (mp4 +
render-report.txt), then finish on the VM.

## Snapshot

Staged from `~/workspace/youtube-tools/shorts/34-en-jobscan-ats-format/`
on 2026-12-03 ~08:20 WIB. If the VM copy changes after this snapshot,
re-push the changed files before triggering a test run (compare sha256).
