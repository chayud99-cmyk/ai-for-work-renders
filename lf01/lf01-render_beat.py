#!/usr/bin/env python3
"""Render ONE PhysicAI LF01 beat (heat conduction) — standalone, single-beat version
of build_lf01.py, for the GitHub Actions matrix (one job per beat, beats 13-40).

Usage: python3 render_beat.py <beat-index>        (e.g. python3 render_beat.py 13)
       python3 lf01/render_beat.py <beat-index>   (on the runner, from repo root)

Paths are relative to THIS script's directory, so the same file works in both places:
  - repo:    lf01/render_beat.py, images at lf01/images/, output to lf01/segments/
  - local:   ~/workspace/.tmp-render/lf01/lf01-render_beat.py (same dir layout)

Logic is copied verbatim from build_lf01.py (same PIL frames, same Ken Burns zoom,
same ffmpeg image2pipe invocation, same 8 fps render rate) so segments are
bit-compatible with the 12 beats already rendered locally (indices 0-11).

Beat durations: package timestamps scaled per chapter to the ACTUAL chapter audio
durations, measured with ffprobe on 2026-12-02 (narration_final.wav is final, so
these are frozen facts — the runner has no ch*.wav files to measure from):
  ch0 19.170958, ch1 86.730958, ch2 104.770958, ch3 96.410958,
  ch4 109.090958, ch5 72.130958, ch6 32.930958   (total 521.234750 s)

If the NEXT beat belongs to a different chapter, this script also renders the
0.4 s chapter-pause segment (last frame held) with the same naming convention
as build_lf01.py: {idx:02d}_{bid}_pause.mp4. Pauses inside the 13-40 range:
after beats 15 (B2g), 23 (B3h), 31 (B4h), 37 (B5f).
"""
import io
import json
import math
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
IMGDIR = os.path.join(ROOT, "images")
SEGDIR = os.path.join(ROOT, "segments")
os.makedirs(SEGDIR, exist_ok=True)

W, H = 1920, 1080
CREAM = (255, 248, 231)
INK = (30, 42, 38)
OCHRE = (227, 167, 47)
PINE = (15, 46, 43)
BLUE = (191, 227, 240)
FPS_RENDER = 8  # PIL frames per second for every beat (same as build_lf01.py)
CHAPTER_PAUSE = 0.4  # seconds of silence between chapters
# LESSON from Part 17 v1 (Bos eye, 22:54 WIB 2 Des): NO beat may be truly static.
# Every beat gets a slow Ken Burns zoom (1.00 -> 1.04) so the image always moves;
# "zoom" beats get a stronger zoom (1.00 -> 1.12). Overlays (TEKS, bars, arrows)
# stay fixed while the image moves underneath.


def find_font(bold=False):
    cands = []
    for root in ("/usr/share/fonts", os.path.expanduser("~/.fonts"), "/usr/local/share/fonts"):
        for dirpath, _, files in os.walk(root):
            for f in files:
                if "NotoSans" in f and f.endswith(".ttf"):
                    cands.append(os.path.join(dirpath, f))
    cands.sort()
    if bold:
        for c in cands:
            if "Bold" in c:
                return c
    for c in cands:
        if "Regular" in c:
            return c
    if cands:
        return cands[0]
    return "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


FONT_BOLD = find_font(bold=True)
FONT_REG = find_font(bold=False)
print("fonts:", FONT_BOLD, "|", FONT_REG)


def font(size, bold=True):
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


# ---------------------------------------------------------------- beat table
# (beat, chapter, image, teks lines, anim, package start, package end)
BEATS = [
    ("B0a", 0, "IMG-01", ["ES YANG SAMA"], "static", 0, 8),
    ("B0b", 0, "IMG-01", ["SUHU SAMA. HASIL BEDA."], "zoom", 8, 15),
    ("B1a", 1, "IMG-02", ["25°C — SAMA"], "static", 15, 30),
    ("B1b", 1, "IMG-02", ["ES YANG SAMA"], "static", 30, 45),
    ("B1c", 1, "IMG-01", ["LOGAM: GENANGAN", "KAYU: UTUH"], "static", 45, 60),
    ("B1d", 1, "IMG-01", ["VIDEO TERATAS CHANNEL"], "static", 60, 75),
    ("B1e", 1, "IMG-03", ["PANAS DATANG DARI RUANGAN"], "arrows", 75, 90),
    ("B1f", 1, "IMG-03", ["PELAT = JALAN PANAS"], "arrows2", 90, 105),
    ("B1g", 1, "IMG-04", ["LOGAM: JALAN TOL", "KAYU: JALAN SETAPAK"], "static", 105, 120),
    ("B2a", 2, "IMG-05", ["SATU ANGKA MENJELASKAN SEMUANYA"], "bars", 120, 135),
    ("B2b", 2, "IMG-05", ["TEMBAGA 401"], "bars", 135, 155),
    ("B2c", 2, "IMG-05", ["ALUMINIUM 237"], "bars", 155, 175),
    ("B2d", 2, "IMG-05", ["KAYU 0,12 — UDARA 0,026"], "bars", 175, 195),
    ("B2e", 2, "IMG-05", ["237 ÷ 0,12 ~ 2.000×"], "count", 195, 210),
    ("B2f", 2, "IMG-05", ["TEMBAGA >3.000×", "BAJA TAHAN KARAT ~125×"], "bars", 210, 225),
    ("B2g", 2, "IMG-06", ["SENDOK LOGAM: PANAS", "SENDOK KAYU: DINGIN"], "static", 225, 240),
    ("B3a", 3, "IMG-08", ["TANGANMU 33–37°C — LANTAI 25°C"], "static", 240, 255),
    ("B3b", 3, "IMG-08", ["PANAS PERGI DARI KAKIMU"], "arrows", 255, 270),
    ("B3c", 3, "IMG-08", ["KERAMIK: CEPAT — KARPET: LAMBAT"], "arrows2", 270, 285),
    ("B3d", 3, "IMG-09", ["GAGANG PINTU LOGAM: DINGIN"], "static", 285, 300),
    ("B3e", 3, "IMG-10", ["SUHU SAMA — RASA BEDA"], "static", 300, 315),
    ("B3f", 3, "IMG-11", ["PAGAR BESI vs BANGKU KAYU"], "static", 315, 330),
    ("B3g", 3, "IMG-08", ["SATU ANGKA, DUA ARAH"], "arrows2", 330, 345),
    ("B3h", 3, "IMG-12", ["SEKARANG KITA UKUR"], "static", 345, 360),
    ("B4a", 4, "IMG-12", ["ALUMINIUM — PLASTIK — KAYU"], "static", 360, 375),
    ("B4b", 4, "IMG-12", ["TIMER BERJALAN"], "timer", 375, 390),
    ("B4c", 4, "IMG-12", ["ALUMINIUM MENANG"], "puddle", 390, 410),
    ("B4d", 4, "IMG-12", ["237 — 0,3 — 0,12"], "numbers", 410, 425),
    ("B4e", 4, "IMG-03", ["PANAS DARI UDARA RUANGAN"], "arrows", 425, 440),
    ("B4f", 4, "IMG-13", ["ES MENCAIR DARI BAWAH"], "static", 440, 455),
    ("B4g", 4, "IMG-13", ["JUJUR: BUKAN 2.000×", "LEBIH CEPAT MENCAIR"], "static", 455, 470),
    ("B4h", 4, "IMG-12", ["RUANGAN DINGIN = BEDA MENGECIL"], "static", 470, 480),
    ("B5a", 5, "IMG-14", ["GAGANG LOGAM: PANAS", "GAGANG KAYU: DINGIN"], "static", 480, 495),
    ("B5b", 5, "IMG-15", ["JAKET TIDAK MENGHANGATKANMU"], "static", 495, 510),
    ("B5c", 5, "IMG-15", ["UDARA: 0,026"], "zoom", 510, 525),
    ("B5d", 5, "IMG-16", ["TERMOS: VAKUM = 0"], "static", 525, 540),
    ("B5e", 5, "IMG-17", ["PEROSOTAN LOGAM vs PLASTIK"], "static", 540, 555),
    ("B5f", 5, "IMG-18", ["WAJAN LOGAM vs PERIUK TANAH"], "static", 555, 570),
    ("B6a", 6, "IMG-19", ["BUKAN SUHUNYA YANG BEDA"], "static", 570, 585),
    ("B6b", 6, "IMG-19", ["JALANNYA PANAS YANG BEDA"], "static", 585, 595),
    ("B6c", 6, "IMG-19", ["BERIKUTNYA: MAGNET DI PIPA TEMBAGA"], "tease", 595, 600),
]

# Chapter audio durations (seconds), measured with ffprobe on 2026-12-02 from the
# final ch0.wav..ch6.wav. Frozen facts — the runner has no chapter wavs.
CHAPTER_DURATIONS = [19.170958, 86.730958, 104.770958, 96.410958,
                     109.090958, 72.130958, 32.930958]

# Bar chart data (package §1): (label, k value) in display order
BARS = [
    ("Tembaga", 401), ("Aluminium", 237), ("Besi", 80), ("Baja karbon", 50),
    ("Baja tahan karat", 15), ("Kaca", 1), ("Air", 0.6), ("Plastik", 0.3),
    ("Kayu", 0.12), ("Udara diam", 0.026),
]
BAR_MAX_W = 1250  # px for k=401
BAR_SCALE = BAR_MAX_W / 401.0


def fmt_k(v):
    # Indonesian decimal comma, as on screen
    if v >= 100:
        return str(int(v))
    s = ("%.3f" % v).rstrip("0").rstrip(".")
    return s.replace(".", ",")


# ---------------------------------------------------------------- image prep
_base_cache = {}


def base_image(img_id):
    if img_id in _base_cache:
        return _base_cache[img_id]
    path = os.path.join(IMGDIR, img_id + ".png")
    im = Image.open(path).convert("RGB")
    w, h = im.size
    if abs(w / h - 16 / 9) < 0.02:
        # already 16:9 (Agnes --size worked) — resize directly, no crop
        im = im.resize((W, H), Image.LANCZOS)
    else:
        # center-crop square to 16:9, then upscale to 1920x1080
        target_h = int(w * 9 / 16)
        top = (h - target_h) // 2
        im = im.crop((0, top, w, top + target_h)).resize((W, H), Image.LANCZOS)
    _base_cache[img_id] = im
    return im


def draw_teks(draw, lines, y=64):
    """Big headline. Numbers inside the text are drawn in ochre (variation, not
    one flat style — Bos eye found plain text boring in Part 17 v1).
    Position: top-center by default; bottom-third banner for the honesty warning
    and the closing payoff lines (variation across the video).
    Text is centred in the pill with anchor 'lm' (the font's line box is 91px
    for 66pt, so 'la' at y would sink the ink to the pill's bottom)."""
    import re
    f = font(66, bold=True)
    # split each line into (text, is_number) runs; numbers = digits, ×, ÷, ., ,, °, %
    def runs(line):
        out = []
        for m in re.finditer(r"[0-9][0-9.,×÷°%]*|[^\d]+", line):
            tok = m.group(0)
            out.append((tok, bool(re.match(r"[0-9]", tok))))
        return out
    line_widths = []
    for line in lines:
        wsum = 0
        for tok, _ in runs(line):
            wsum += draw.textlength(tok, font=f)
        line_widths.append(wsum)
    maxw = max(line_widths)
    LH = 84
    pad_x, pad_y = 28, 16
    x0 = (W - maxw) // 2 - pad_x
    x1 = (W + maxw) // 2 + pad_x
    y1 = y + len(lines) * LH + 2 * pad_y
    draw.rounded_rectangle([x0, y, x1, y1], radius=18,
                           fill=(255, 248, 231, 235), outline=INK, width=3)
    for i, line in enumerate(lines):
        cy = y + pad_y + i * LH + LH // 2
        x = (W - line_widths[i]) / 2
        for tok, is_num in runs(line):
            draw.text((x, cy), tok, font=f, fill=OCHRE if is_num else INK, anchor="lm")
            x += draw.textlength(tok, font=f)


def draw_arrow(draw, x1, y1, x2, y2, width=10, color=OCHRE):
    draw.line([x1, y1, x2, y2], fill=color, width=width)
    ang = math.atan2(y2 - y1, x2 - x1)
    L = 34
    for da in (2.6, -2.6):
        draw.line([x2, y2, x2 + L * math.cos(ang + da), y2 + L * math.sin(ang + da)],
                  fill=color, width=width)


def draw_timer(draw, seconds):
    mm = int(seconds // 60)
    ss = int(seconds % 60)
    t = f"{mm:02d}:{ss:02d}"
    f = font(72, bold=True)
    tw = draw.textlength(t, font=f)
    x0 = W - tw - 60
    draw.rounded_rectangle([x0 - 24, 56, W - 36, 56 + 96], radius=16,
                           fill=(30, 42, 38), outline=OCHRE, width=3)
    draw.text((x0, 64), t, font=f, fill=(255, 248, 231))


# ---------------------------------------------------------------- bar chart
def draw_bars(draw, visible, progress):
    """Draw the bar chart on top of IMG-05.
    visible: list of bar indices fully shown; progress: 0..1 growth of the LAST visible bar.
    """
    f_lab = font(34, bold=True)
    f_val = font(34, bold=True)
    x_label = 60
    x_bar = 470
    y0 = 240
    row_h = 72
    # Title above the bars (x=470): IMG-05 carries small ochre tick marks at its
    # left/right edges, and the title at x=60 collided with one (smoke test).
    # Title y=190: clears the TEKS pill (bottom 180) AND the first bar row (240).
    # (Fix 2026-12-03: title was at y=150, fully hidden behind the TEKS pill.)
    draw.text((470, 190), "KONDUKTIVITAS TERMAL  (W/m·K)", font=font(40, bold=True), fill=INK)
    for i, (label, k) in enumerate(BARS):
        y = y0 + i * row_h
        draw.text((x_label, y + 8), label, font=f_lab, fill=INK)
        if i < len(visible):
            frac = 1.0 if i < len(visible) - 1 else progress
            bw = max(10, int(BAR_SCALE * k * frac))
            draw.rectangle([x_bar, y, x_bar + bw, y + 44], fill=OCHRE, outline=INK, width=2)
            if frac > 0.25:
                draw.text((x_bar + bw + 16, y + 8), fmt_k(k), font=f_val, fill=INK)


# bar state per beat: which bars are visible (cumulative)
BAR_STATE = {
    "B2a": [], "B2b": [0], "B2c": [0, 1, 2, 3], "B2d": list(range(10)),
    "B2e": list(range(10)), "B2f": list(range(10)),
}


def render_beat_frame(beat, t01, elapsed):
    """Render one frame of a beat. t01: 0..1 progress in the beat. elapsed: seconds into the beat.
    The base image ALWAYS moves (slow Ken Burns zoom); overlays stay fixed."""
    bid, ch, img_id, teks, anim, _, _ = beat
    base = base_image(img_id).copy()
    # unified zoom: 1.00 -> 1.04 (all beats), 1.00 -> 1.12 ("zoom" beats)
    z = 1.0 + (0.12 if anim == "zoom" else 0.04) * t01
    cw, chh = int(W / z), int(H / z)
    cx, cy = W // 2, H // 2  # centred: any offset pushes the crop out of bounds (black bars)
    base = base.crop((cx - cw // 2, cy - chh // 2, cx + cw // 2, cy + chh // 2))
    base = base.resize((W, H), Image.LANCZOS)
    draw = ImageDraw.Draw(base, "RGBA")
    if anim in ("bars", "count"):
        vis = BAR_STATE.get(bid, list(range(10)))
        draw_bars(draw, vis, t01 if anim == "bars" else 1.0)
        if anim == "count":
            # quotient 237 / 0.12 counting up to ~1975
            q = 1975 * t01
            f = font(88, bold=True)
            txt = f"237 ÷ 0,12 = {int(q):,}".replace(",", ".")
            tw = draw.textlength(txt, font=f)
            draw.rounded_rectangle([(W - tw) / 2 - 28, 880, (W + tw) / 2 + 28, 880 + 110],
                                   radius=16, fill=(30, 42, 38))
            draw.text(((W - tw) / 2, 888), txt, font=f, fill=(255, 248, 231))
    if anim == "timer":
        draw_timer(draw, elapsed)
    if anim == "puddle":
        draw_timer(draw, 15 + elapsed)
        # growing puddle under the aluminium (left) plate
        r = int(150 * min(1.0, t01 * 1.2))
        draw.ellipse([480 - r, 690, 480 + r, 690 + int(r * 0.32)], fill=BLUE + (170,))
    if anim == "numbers":
        f = font(56, bold=True)
        for x, v in ((480, "237"), (960, "0,3"), (1440, "0,12")):
            tw = draw.textlength(v, font=f)
            draw.rounded_rectangle([x - tw / 2 - 18, 800, x + tw / 2 + 18, 800 + 76],
                                   radius=14, fill=(30, 42, 38))
            draw.text((x - tw / 2, 806), v, font=f, fill=(255, 248, 231))
    if anim == "arrows":
        draw_arrow(draw, 480, 300, 480, 700, width=14)
        draw_arrow(draw, 960, 300, 960, 700, width=14)
        draw_arrow(draw, 1440, 300, 1440, 700, width=14)
    if anim == "arrows2":
        draw_arrow(draw, 480, 300, 480, 700, width=22)
        draw_arrow(draw, 960, 300, 960, 700, width=8)
        draw_arrow(draw, 1440, 300, 1440, 700, width=8)
    if anim == "tease":
        # small schematic: copper pipe + magnet (Part 16 tease)
        draw.rounded_rectangle([1560, 700, 1700, 980], radius=12, fill=(192, 122, 53),
                               outline=INK, width=4)
        draw.ellipse([1590, 640, 1670, 700], fill=(200, 200, 205), outline=INK, width=3)
        f = font(34, bold=True)
        draw.text((1560, 990), "MAGNET + TEMBAGA", font=f, fill=INK)
    # TEKS position: bottom-third banner for the closing payoff lines only
    # (variation). B4g stays top — its bottom banner covered the 5 heat arrows
    # in IMG-13 (smoke test). Bottom banner sits at y=760, clear of captions.
    teks_y = 760 if bid in ("B6a", "B6b") else 64
    draw_teks(draw, teks, y=teks_y)
    return base


# ---------------------------------------------------------------- durations
def beat_duration(idx):
    """Scale package timestamps for beat idx to the actual chapter audio duration."""
    beat = BEATS[idx]
    _, ch, _, _, _, s, e = beat
    ch_beats = [b for b in BEATS if b[1] == ch]
    ch_start = min(b[5] for b in ch_beats)
    ch_end = max(b[6] for b in ch_beats)
    scale = CHAPTER_DURATIONS[ch] / (ch_end - ch_start)
    return (e - s) * scale


# ---------------------------------------------------------------- render
def render_beat(idx):
    beat = BEATS[idx]
    bid = beat[0]
    dur = beat_duration(idx)
    nframes = max(2, int(dur * FPS_RENDER))
    frames = []
    for fi in range(nframes):
        t01 = fi / max(1, nframes - 1) if nframes > 1 else 0.0
        elapsed = t01 * dur
        frames.append(render_beat_frame(beat, t01, elapsed))
    seg = os.path.join(SEGDIR, f"{idx:02d}_{bid}.mp4")
    cmd = ["ffmpeg", "-y", "-v", "error",
           "-f", "image2pipe", "-framerate", str(FPS_RENDER), "-i", "-",
           "-vf", "fps=24,format=yuv420p", "-c:v", "libx264", "-crf", "18",
           "-preset", "medium", "-t", f"{dur:.3f}", seg]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for fr in frames:
        buf = io.BytesIO()
        fr.save(buf, format="PNG")
        p.stdin.write(buf.getvalue())
    p.stdin.close()
    p.wait()
    if p.returncode != 0:
        raise RuntimeError(f"ffmpeg failed for {bid}")
    print(f"  {bid} {beat[4]} {dur:.2f}s -> {seg}")
    out = [seg]
    # chapter pause: hold this beat's last frame for CHAPTER_PAUSE seconds
    # when the next beat belongs to a different chapter.
    if idx < len(BEATS) - 1 and BEATS[idx + 1][1] != beat[1]:
        pseg = os.path.join(SEGDIR, f"{idx:02d}_{bid}_pause.mp4")
        cmd = ["ffmpeg", "-y", "-v", "error", "-loop", "1",
               "-f", "image2pipe", "-framerate", "24", "-i", "-",
               "-vf", "fps=24,format=yuv420p", "-c:v", "libx264", "-crf", "18",
               "-preset", "medium", "-t", f"{CHAPTER_PAUSE:.3f}", pseg]
        p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        buf = io.BytesIO()
        frames[-1].save(buf, format="PNG")
        p.stdin.write(buf.getvalue())
        p.stdin.close()
        p.wait()
        if p.returncode != 0:
            raise RuntimeError(f"ffmpeg failed for {bid} pause")
        out.append(pseg)
        print(f"  {bid} pause {CHAPTER_PAUSE:.2f}s -> {pseg}")
    return out


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("usage: python3 render_beat.py <beat-index 0-40>", file=sys.stderr)
        sys.exit(2)
    idx = int(sys.argv[1])
    if not 0 <= idx < len(BEATS):
        print(f"beat index out of range: {idx} (0-{len(BEATS) - 1})", file=sys.stderr)
        sys.exit(2)
    segs = render_beat(idx)
    print("done:", ", ".join(segs))
