"""Check colour space / ICC info of the embedded card images (run from the workspace root)."""
import io

import pymupdf
from PIL import Image, features

print("webp support:", features.check("webp"))
doc = pymupdf.open("reference/Reference assets Weeding guide.pdf")
for xref in (34, 42, 62, 99):
    info = doc.extract_image(xref)
    im = Image.open(io.BytesIO(info["image"]))
    print(xref, info["colorspace"], info.get("cs-name"), "icc_in_jpeg=", "icc_profile" in im.info, im.mode)
    print("   pdf obj:", doc.xref_object(xref, compressed=True)[:200].replace("\n", " "))
