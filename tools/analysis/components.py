"""Print bounding boxes of non-background regions in each reference card."""
import glob
import os

import numpy as np
from PIL import Image
from scipy import ndimage

BG = np.array([250, 244, 228])

for f in sorted(glob.glob("reference/extracted/c*.jpeg")):
    name = os.path.basename(f)
    if name.startswith("c01"):
        continue
    im = np.asarray(Image.open(f).convert("RGB")).astype(int)
    h, w, _ = im.shape
    diff = np.abs(im - BG).max(-1)
    mask = diff > 14
    # ignore rounded-corner artefacts and the 3px frame
    yy, xx = np.mgrid[0:h, 0:w]
    r = 60
    corner = np.zeros_like(mask)
    for cy, cx in [(r, r), (r, w - r), (h - r, r), (h - r, w - r)]:
        inside_box = ((yy < r) | (yy > h - r)) & ((xx < r) | (xx > w - r))
        corner |= inside_box & (((yy - cy) ** 2 + (xx - cx) ** 2) > (r - 6) ** 2)
    mask &= ~corner
    mask[:3, :] = mask[-3:, :] = False
    mask[:, :3] = mask[:, -3:] = False
    grown = ndimage.binary_dilation(mask, iterations=10)
    lab, n = ndimage.label(grown)
    objs = ndimage.find_objects(lab)
    print(f"== {name} {w}x{h} components={n}")
    rows = []
    for i, sl in enumerate(objs):
        ys, xs = sl
        area = int((mask[sl] & (lab[sl] == i + 1)).sum())
        if area < 150:
            continue
        rows.append((ys.start, xs.start, xs.stop, ys.stop, area))
    for y0, x0, x1, y1, area in sorted(rows):
        print(f"   x {x0:4d}-{x1:4d}  y {y0:4d}-{y1:4d}  ({x1-x0}x{y1-y0})  ink={area}")
