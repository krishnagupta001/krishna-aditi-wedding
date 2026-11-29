"""Measure rods and paper of the scroll in the closed and open reference cards.
Run from the workspace root."""
import numpy as np
from PIL import Image

for name in ["c02_scroll_closed", "c02_scroll_open"]:
    im = np.asarray(Image.open(f"reference/extracted/{name}.jpeg").convert("RGB")).astype(int)
    h, w, _ = im.shape
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    rod = (r - b > 40) & (r < 235) & (g < 215)          # brown/gold wood
    col = rod[:, 560].copy()
    col[:450] = False          # skip the flowers at the top
    col[1750:] = False
    ys = np.nonzero(col)[0]
    runs = np.split(ys, np.nonzero(np.diff(ys) > 3)[0] + 1)
    print(f"== {name}")
    for run in runs:
        if len(run) < 20:
            continue
        y0, y1 = int(run.min()), int(run.max())
        mid = (y0 + y1) // 2
        xs = np.nonzero(rod[mid])[0]
        xs = xs[(xs > 100) & (xs < 1100)]
        capcol = rod[:, xs.min() + 15]
        cys = np.nonzero(capcol[y0 - 25:y1 + 25])[0] + y0 - 25
        print(f"  rod body y {y0}-{y1} (h={y1 - y0 + 1}); full x {xs.min()}-{xs.max()} (w={xs.max() - xs.min() + 1}); "
              f"cap y {cys.min()}-{cys.max()} (h={cys.max() - cys.min() + 1})")
        # cap width: where the darker cap colour ends along the middle row
        row = im[mid, xs.min():xs.min() + 90]
        lum = row @ np.array([0.299, 0.587, 0.114])
        jump = np.nonzero(np.diff(lum) > 18)[0]
        print(f"     cap->body transition at x offset {jump[:3]} (lum {lum[:3].round()}..)")
    # paper: brighter than card paper in blue channel
    paper = (b > 234) & (r > 250) & (g > 247)
    for y in ([760, 860] if "closed" in name else [760, 1000, 1300, 1560]):
        xs = np.nonzero(paper[y])[0]
        xs = xs[(xs > 150) & (xs < 1000)]
        print(f"  paper row y={y}: x {xs.min()}-{xs.max()} (w={xs.max() - xs.min() + 1})")
    xs_mid = 560
    pcol = np.nonzero(paper[:, xs_mid])[0]
    pcol = pcol[(pcol > 450) & (pcol < 1800)]
    print(f"  paper column x={xs_mid}: y {pcol.min()}-{pcol.max()}")
    # paper side edge colour
    print("  edge sample y=760:", [tuple(int(v) for v in im[760, x]) for x in range(200, 216, 2)])
