"""Rebuild cards from the extracted pieces on plain paper, next to the original,
to check the cut-outs visually. Run from the workspace root."""
import re
import pathlib

from PIL import Image

ROOT = pathlib.Path(".")
ART = ROOT / "site" / "assets" / "art"
SRC = ROOT / "reference" / "extracted"
OUT = pathlib.Path("/tmp/invite-check")
OUT.mkdir(exist_ok=True)
PAPER = (251, 245, 229)

rules = {}
for line in (ROOT / "site" / "css" / "art.css").read_text().splitlines():
    m = re.match(r"\.art--([\w-]+) \{ (left|right): ([\d.]+)%; (top|bottom): ([\d.]+)%; width: ([\d.]+)%;", line)
    if m:
        rules[m.group(1)] = (m.group(2), float(m.group(3)), m.group(4), float(m.group(5)), float(m.group(6)))

layouts = {
    "c02_scroll_closed": ["peony-tl", "peony-br"],
    "c03_blessings": ["bells-long", "bells-short", "lotus-pair", "lotus-small"],
    "c04_families": ["wildflower-tl", "peony-br2"],
    "c07_wishes": ["peony-tl"],
    "c08_photos": ["peony-tr", "lotus-pair", "lotus-small"],
    "c09_rsvp": ["peony-tr", "peony-bl"],
    "c10_venue": ["wildflower-tr", "brass-l", "brass-r"],
}


def place(card, name):
    hk, hv, vk, vv, wv = rules[name]
    piece = Image.open(ART / f"{name}.webp")
    W, H = card.size
    pw = round(W * wv / 100)
    ph = round(piece.height * pw / piece.width)
    piece = piece.resize((pw, ph), Image.LANCZOS)
    x = round(W * hv / 100) if hk == "left" else W - round(W * hv / 100) - pw
    y = round(H * vv / 100) if vk == "top" else H - round(H * vv / 100) - ph
    card.alpha_composite(piece, (x, y))


def pair(orig, rebuilt, name, scale=0.45):
    o = orig.convert("RGB")
    r = rebuilt.convert("RGB")
    w, h = int(o.width * scale), int(o.height * scale)
    sheet = Image.new("RGB", (w * 2 + 20, h), (120, 120, 120))
    sheet.paste(o.resize((w, h), Image.LANCZOS), (0, 0))
    sheet.paste(r.resize((w, h), Image.LANCZOS), (w + 20, 0))
    sheet.save(OUT / f"{name}.jpg", quality=88)


for src, names in layouts.items():
    orig = Image.open(SRC / f"{src}.jpeg")
    card = Image.new("RGBA", orig.size, PAPER + (255,))
    for n in names:
        place(card, n)
    pair(orig, card, src)

for fn in ["mehndi", "sangeet", "haldi", "vivah"]:
    orig = Image.open(SRC / f"c05_{fn}.jpeg")
    card = Image.new("RGBA", orig.size, PAPER + (255,))
    card.alpha_composite(Image.open(ART / f"fn-{fn}.webp"))
    pair(orig, card, f"c05_{fn}")

orig = Image.open(SRC / "c01_ganesh.jpeg")
pair(orig, Image.open(ART / "ganesh.webp"), "c01_ganesh")
# close-up of the inpainted shloka area
g = Image.open(ART / "ganesh.webp").crop((250, 120, 930, 500))
o = orig.crop((250, 120, 930, 500))
sheet = Image.new("RGB", (680, 780), (120, 120, 120))
sheet.paste(o, (0, 0))
sheet.paste(g, (0, 400))
sheet.save(OUT / "ganesh_closeup.jpg", quality=90)

# monogram ornaments on scroll paper, enlarged
m = Image.new("RGBA", (200, 120), (254, 250, 238, 255))
m.alpha_composite(Image.open(ART / "mono-sprig.webp"), (20, 20))
m.alpha_composite(Image.open(ART / "mono-dot.webp"), (120, 20))
m.resize((800, 480), Image.NEAREST).convert("RGB").save(OUT / "mono.jpg", quality=92)

# alpha check: pieces over a dark background reveal halos / leftover paper
for n in ["peony-tl", "lotus-pair", "bells-long", "brass-l", "wildflower-tl"]:
    p = Image.open(ART / f"{n}.webp")
    bg = Image.new("RGBA", p.size, (40, 60, 90, 255))
    bg.alpha_composite(p)
    bg.convert("RGB").save(OUT / f"alpha_{n}.jpg", quality=85)
print("ok", sorted(x.name for x in OUT.iterdir()))
