"""Crop the same region (in % of the card) from a reference card and a website screenshot and
put them side by side, for close checks.  Run from the workspace root:
    python tools/analysis/crop_pair.py REF.jpeg SHOT.png x0 y0 x1 y1 OUT.png     (x/y in % of the card)
"""
import sys

from PIL import Image

ref_path, shot_path = sys.argv[1], sys.argv[2]
x0, y0, x1, y1 = (float(v) for v in sys.argv[3:7])
out = sys.argv[7]
ref = Image.open(ref_path).convert("RGB")
shot = Image.open(shot_path).convert("RGB").resize(ref.size, Image.LANCZOS)
w, h = ref.size
box = (int(x0 / 100 * w), int(y0 / 100 * h), int(x1 / 100 * w), int(y1 / 100 * h))
a, b = ref.crop(box), shot.crop(box)
pair = Image.new("RGB", (a.width * 2 + 20, a.height), (200, 60, 60))
pair.paste(a, (0, 0))
pair.paste(b, (a.width + 20, 0))
pair.save(out)
print("left = reference, right = website:", out, pair.size)
