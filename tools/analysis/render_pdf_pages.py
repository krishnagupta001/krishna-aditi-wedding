"""Render pages of the reference invite PDF as PNG, for side-by-side checks of the
swipe rows (page 3). Run from the workspace root."""
import pathlib

import pymupdf

ROOT = pathlib.Path(__file__).resolve().parents[2]
doc = pymupdf.open(ROOT / "reference" / "Reference assets Weeding guide.pdf")
for number in (3,):
    pix = doc[number - 1].get_pixmap(dpi=200)
    out = ROOT / "reference" / "extracted" / f"pdf-page-{number}.png"
    pix.save(out)
    print("wrote", out.relative_to(ROOT), pix.width, "x", pix.height)
