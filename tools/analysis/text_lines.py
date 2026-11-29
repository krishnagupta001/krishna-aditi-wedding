"""Tight boxes of the printed text lines on each reference card, to calibrate the
live text. Prints px and percentages (x/size as % of width, y as % of height).
Run from the workspace root."""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, "tools")
from extract_art import PAPER, card_shape  # noqa: E402

# card -> (file, x-range and y-range that contain the text, excluding the art)
ZONES = {
    "scroll_closed": ("c02_scroll_closed", (219, 1000, 944, 1200)),
    "scroll_open": ("c02_scroll_open", (219, 600, 944, 1650)),
    "blessings": ("c03_blessings", (60, 815, 1100, 1250)),
    "families": ("c04_families", (140, 690, 1020, 1400)),
    "mehndi": ("c05_mehndi", (40, 530, 640, 1250)),
    "sangeet": ("c05_sangeet", (420, 330, 1060, 1100)),
    "haldi": ("c05_haldi", (50, 400, 645, 1180)),
    "vivah": ("c05_vivah", (340, 330, 1110, 1200)),
    "wishes": ("c07_wishes", (60, 480, 1100, 1600)),
    "photos": ("c08_photos", (60, 480, 1100, 1200)),
    "rsvp": ("c09_rsvp", (230, 740, 940, 1430)),
    "venue": ("c10_venue", (230, 440, 940, 1240)),
}

if __name__ == "__main__":
    for card, (f, (x0, y0, x1, y1)) in ZONES.items():
        im = np.asarray(Image.open(f"reference/extracted/{f}.jpeg").convert("RGB")).astype(float)
        h, w, _ = im.shape
        ink = (np.abs(im - PAPER).max(-1) > 40) & card_shape(h, w)
        zone = np.zeros_like(ink)
        zone[y0:y1, x0:x1] = True
        ink &= zone
        rows = np.nonzero(ink.any(1))[0]
        if not len(rows):
            continue
        runs = np.split(rows, np.nonzero(np.diff(rows) > 4)[0] + 1)
        print(f"== {card} ({w}x{h})")
        for run in runs:
            ry0, ry1 = int(run.min()), int(run.max()) + 1
            if ry1 - ry0 < 6:
                continue
            cols = np.nonzero(ink[ry0:ry1].any(0))[0]
            cx0, cx1 = int(cols.min()), int(cols.max()) + 1
            print(f"   y {ry0:4d}-{ry1:4d} h={ry1 - ry0:3d}  x {cx0:4d}-{cx1:4d} w={cx1 - cx0:4d}   "
                  f"| top {ry0 / h * 100:5.2f}%  mid {(ry0 + ry1) / 2 / h * 100:5.2f}%  "
                  f"h {(ry1 - ry0) / w * 100:5.2f}cqw  centre-x {(cx0 + cx1) / 2 / w * 100:5.2f}%  w {(cx1 - cx0) / w * 100:5.2f}cqw")
