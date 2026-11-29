"""Compare the printed text lines of each reference card with the website screenshot of the
same card: top and height of every line (as % of card height and cqw), side by side.
The website uses the real wedding details, so line widths differ; tops and heights are what
should line up.

It reads the calibration screenshots, where the page shows the reference's own sample
details, so both sides have the same words. Run from the workspace root:
    node tools/test/screenshots.mjs --sample 390x844
    python tools/analysis/compare_lines.py 390x844
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, "tools")
sys.path.insert(0, "tools/analysis")
from extract_art import PAPER, card_shape  # noqa: E402
from text_lines import ZONES  # noqa: E402

SIZE = sys.argv[1] if len(sys.argv) > 1 else "390x844"
DIR = f"tools/test/screenshots/calibration/{SIZE}"
SHOTS = {
    "scroll_closed": "02a-scroll-closed",
    "scroll_open": "02c-scroll-open",
    "families": "03-families",
    "mehndi": "04b-mehndi-full-screen",
    "sangeet": "04c-sangeet-full-screen",
    "haldi": "04d-haldi-full-screen",
    "vivah": "04e-shubh-vivah-full-screen",
    "wishes": "05a-wishes",
    "photos": "06a-album",
    "rsvp": "07-rsvp",
    "venue": "08-venue",
}


def lines(im, zone):
    h, w, _ = im.shape
    x0, y0, x1, y1 = zone
    ink = (np.abs(im - PAPER).max(-1) > 40) & card_shape(h, w)
    mask = np.zeros_like(ink)
    mask[y0:y1, x0:x1] = True
    ink &= mask
    rows = np.nonzero(ink.any(1))[0]
    out = []
    if not len(rows):
        return out
    for run in np.split(rows, np.nonzero(np.diff(rows) > 4)[0] + 1):
        ry0, ry1 = int(run.min()), int(run.max()) + 1
        if ry1 - ry0 < 6:
            continue
        cols = np.nonzero(ink[ry0:ry1].any(0))[0]
        cx0, cx1 = int(cols.min()), int(cols.max()) + 1
        out.append((ry0 / h * 100, (ry1 - ry0) / w * 100, (cx0 + cx1) / 2 / w * 100, (cx1 - cx0) / w * 100))
    return out


def ganesh_lines(im):
    """The shloka is brown on a textured background: dark pixels between the top bells."""
    h, w, _ = im.shape
    lum = im @ np.array([0.299, 0.587, 0.114])
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    ink = (lum < 150) & (r - b > 25)
    mask = np.zeros_like(ink)
    mask[150:520, 290:880] = True
    ink &= mask
    ink = ndimage.binary_opening(ink, iterations=1)
    rows = np.nonzero(ink.sum(1) > 2)[0]
    out = []
    for run in np.split(rows, np.nonzero(np.diff(rows) > 6)[0] + 1):
        ry0, ry1 = int(run.min()), int(run.max()) + 1
        if ry1 - ry0 < 10:
            continue
        cols = np.nonzero(ink[ry0:ry1].any(0))[0]
        cx0, cx1 = int(cols.min()), int(cols.max()) + 1
        out.append((ry0 / h * 100, (ry1 - ry0) / w * 100, (cx0 + cx1) / 2 / w * 100, (cx1 - cx0) / w * 100))
    return out


SHOTS = {"ganesh": "01-ganesh", **SHOTS}
for card, shot in SHOTS.items():
    ref_file, zone = ZONES[card] if card != "ganesh" else ("c01_ganesh", None)
    ref = np.asarray(Image.open(f"reference/extracted/{ref_file}.jpeg").convert("RGB")).astype(float)
    h, w, _ = ref.shape
    site = Image.open(f"{DIR}/{shot}.png").convert("RGB").resize((w, h), Image.LANCZOS)
    site = np.asarray(site).astype(float)
    if card == "ganesh":
        a, b = ganesh_lines(ref), ganesh_lines(site)
    else:
        if card == "scroll_open":   # keep the paper's side edges out of the zone
            zone = (zone[0] + 8, zone[1] + 12, zone[2] - 8, zone[3])
        # keep artwork out of the zone: wildflower (venue), bead strings (vivah, sangeet)
        zone = {"venue": (230, 440, 760, 1300), "vivah": (482, 330, 1110, 1200),
                "sangeet": (452, 330, 1060, 1100)}.get(card, zone)
        a, b = lines(ref, zone), lines(site, zone)
    print(f"== {card}  (reference {ref_file} | website {shot})")
    print("      reference: top%   h cqw  cx%   w cqw   |   website: top%   h cqw  cx%   w cqw   | d top%")
    for i in range(max(len(a), len(b))):
        ra = a[i] if i < len(a) else None
        rb = b[i] if i < len(b) else None
        left = f"{ra[0]:6.2f} {ra[1]:6.2f} {ra[2]:5.1f} {ra[3]:6.2f}" if ra else " " * 27
        right = f"{rb[0]:6.2f} {rb[1]:6.2f} {rb[2]:5.1f} {rb[3]:6.2f}" if rb else " " * 27
        d = f"{rb[0] - ra[0]:+6.2f}" if ra and rb else ""
        print(f"   {i:2d}        {left}   |          {right}   | {d}")
