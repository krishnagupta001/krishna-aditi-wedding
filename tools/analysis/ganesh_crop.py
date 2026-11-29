"""Crop the printed shloka from the reference Ganesh card and measure each line, for
font_candidates.mjs. Run from the workspace root."""
import numpy as np
from PIL import Image
from scipy import ndimage

im = Image.open("reference/extracted/c01_ganesh.jpeg").convert("RGB")
x0, y0, x1, y1 = 270, 170, 890, 470
crop = im.crop((x0, y0, x1, y1))
crop.save("tools/analysis/ganesh_text_crop.png")
a = np.asarray(crop).astype(float)
lum = a @ np.array([0.299, 0.587, 0.114])
ink = (lum < 150) & (a[..., 0] - a[..., 2] > 25)
ink = ndimage.binary_opening(ink, iterations=1)
ink[:130, :330 - x0] = False   # the bells either side of the om line
ink[:130, 830 - x0:] = False
rows = np.nonzero(ink.sum(1) > 2)[0]
W = x1 - x0
h_card, w_card = 2070, 1164
for run in np.split(rows, np.nonzero(np.diff(rows) > 6)[0] + 1):
    ry0, ry1 = int(run.min()), int(run.max()) + 1
    if ry1 - ry0 < 10:
        continue
    cols = np.nonzero(ink[ry0:ry1].sum(0) > 0)[0]
    cx0, cx1 = int(cols.min()), int(cols.max()) + 1
    print(f"rows {ry0 + y0}-{ry1 + y0} (top {(ry0 + y0) / h_card * 100:.2f}%, h {(ry1 - ry0) / w_card * 100:.2f}cqw)  "
          f"cols {cx0 + x0}-{cx1 + x0}  width/crop {(cx1 - cx0) / W:.3f}  width {(cx1 - cx0) / w_card * 100:.2f}cqw  "
          f"centre {(cx0 + cx1) / 2 + x0:.0f}px ({((cx0 + cx1) / 2 + x0) / w_card * 100:.1f}%)")
