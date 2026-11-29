"""Save zoomed crops of interesting regions for visual inspection."""
import sys

from PIL import Image

SRC = "reference/extracted/"
crops = {
    "z_corner": ("c03_blessings.jpeg", (0, 0, 90, 90), 4),
    "z_rod": ("c02_scroll_closed.jpeg", (140, 510, 1030, 640), 1),
    "z_mono": ("c02_scroll_closed.jpeg", (440, 600, 740, 900), 2),
    "z_shloka": ("c01_ganesh.jpeg", (280, 180, 890, 470), 1),
    "z_ganesh_corner": ("c01_ganesh.jpeg", (1064, 0, 1164, 100), 4),
}
for name, (f, box, s) in crops.items():
    im = Image.open(SRC + f).convert("RGB").crop(box)
    if s != 1:
        im = im.resize((im.width * s, im.height * s), Image.NEAREST)
    im.save(f"reference/extracted/{name}.png")
print("ok")
