#!/usr/bin/env python3
"""
Cut the artwork out of the reference invite PDF, unchanged, so the website can
place it on live (editable) cards.

Nothing is redrawn or generated. Each card image embedded in the PDF is read at
full resolution; the cream paper is made transparent ("colour to alpha" against
the exact paper colour, so placing a piece back on that paper reproduces the
original pixels); printed sample text is left out of the cut. The Ganesh card is
kept whole: only its printed shloka is painted over from the surrounding
background so the live shloka can fade in on top.

Run from the workspace root:
    python tools/extract_art.py
Needs: pymupdf pillow numpy scipy opencv-python-headless

Writes:
    site/assets/art/*.webp    artwork pieces
    site/css/art.css          piece positions (percent of card size, from the PDF)
    site/assets/og-image.jpg  link-preview image (crop of the Ganesh card)
"""
from __future__ import annotations

import io
import pathlib

import cv2
import numpy as np
import pymupdf
from PIL import Image
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parents[1]
PDF = ROOT / "reference" / "Reference assets Weeding guide.pdf"
SITE = ROOT / "site"
OUT = SITE / "assets" / "art"
CSS = SITE / "css" / "art.css"

PAPER = np.array([251, 245, 229], float)   # card paper, measured from the PDF (#fbf5e5)
SCROLL = np.array([254, 250, 238], float)  # scroll paper (#fefaee)
CORNER_R = 30                              # rounded-corner radius of the PDF cards, px

# xref of each card image inside the reference PDF
CARDS = {
    "ganesh": 34, "scroll": 42, "blessings": 50, "families": 54,
    "mehndi": 62, "sangeet": 69, "haldi": 73, "vivah": 77,
    "wishes": 95, "photos": 99, "rsvp": 103, "venue": 107,
}

# Art pieces: card -> {piece name: [approximate boxes (x0, y0, x1, y1) of its regions]}
PIECES = {
    "scroll": {
        "peony-tl": [(0, 0, 637, 345)],
        "peony-br": [(472, 1331, 1164, 2070)],
    },
    "families": {
        "wildflower-tl": [(0, 0, 400, 792)],
        "peony-br2": [(471, 1256, 1164, 2070)],
    },
    "photos": {
        "peony-tr": [(528, 0, 1164, 345)],
    },
    "rsvp": {
        "peony-bl": [(0, 1137, 694, 2070), (0, 1915, 217, 2070), (399, 2030, 524, 2070)],
    },
    "venue": {
        "wildflower-tr": [(765, 0, 1164, 878)],
        "brass-l": [(0, 1331, 800, 2070)],
        "brass-r": [(853, 1734, 1164, 2070)],
    },
}

# Function cards keep all their art in one full-size layer; regions lying fully
# inside the text zone are the printed sample text and are left out.
# layer name -> (source card, text zone)
FUNCTION_LAYERS = {
    "mehndi": ("mehndi", (40, 530, 640, 1250)),
    "sangeet": ("sangeet", (420, 330, 1060, 1100)),
    "haldi": ("haldi", (50, 400, 645, 1180)),
    "vivah": ("vivah", (340, 330, 1110, 1200)),
    # Bidaai has no card in the reference: it uses the bells and lotuses of the
    # "With the blessings of" card.
    "bidaai": ("blessings", (60, 815, 1100, 1250)),
}


def load_cards() -> dict[str, np.ndarray]:
    doc = pymupdf.open(PDF)
    cards = {}
    for name, xref in CARDS.items():
        info = doc.extract_image(xref)
        cards[name] = np.asarray(Image.open(io.BytesIO(info["image"])).convert("RGB")).astype(float)
    return cards


def card_shape(h: int, w: int, r: int = CORNER_R) -> np.ndarray:
    """True inside the card's rounded rectangle (outside it is the PDF page colour)."""
    yy, xx = np.mgrid[0:h, 0:w]
    inside = np.ones((h, w), bool)
    for cy, cx in [(r, r), (r, w - 1 - r), (h - 1 - r, r), (h - 1 - r, w - 1 - r)]:
        in_corner = (np.abs(yy - cy) <= r) & (np.abs(xx - cx) <= r)
        in_corner &= ((yy < r) if cy == r else (yy > cy)) & ((xx < r) if cx == r else (xx > cx))
        inside &= ~(in_corner & (((yy - cy) ** 2 + (xx - cx) ** 2) > r ** 2))
    return inside


def ink_labels(im: np.ndarray, grow: int = 10):
    """Label connected regions that differ from the paper."""
    h, w, _ = im.shape
    mask = (np.abs(im - PAPER).max(-1) > 14) & card_shape(h, w)
    lab, _ = ndimage.label(ndimage.binary_dilation(mask, iterations=grow))
    return lab, ndimage.find_objects(lab)


def bbox_iou(a, b) -> float:
    ix = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union else 0.0


def sl_box(sl):
    ys, xs = sl
    return (xs.start, ys.start, xs.stop, ys.stop)


def colour_to_alpha(im: np.ndarray, bg: np.ndarray, dead: float = 3.0):
    """Unmix the paper colour. Returns (rgb 0-255, alpha 0-1) such that
    alpha*rgb + (1-alpha)*bg reproduces the original (minus JPEG noise)."""
    d = im - bg
    d = np.sign(d) * np.maximum(np.abs(d) - dead, 0)
    p = (bg + d) / 255.0
    b = bg / 255.0
    a_hi = np.where(p > b, (p - b) / np.maximum(1 - b, 1e-6), 0)
    a_lo = np.where(p < b, (b - p) / np.maximum(b, 1e-6), 0)
    a = np.clip(np.maximum(a_hi, a_lo).max(-1), 0, 1)
    f = np.clip((p - (1 - a[..., None]) * b) / np.maximum(a, 1e-6)[..., None], 0, 1)
    return f * 255.0, a


def save_rgba(rgb, alpha, path: pathlib.Path):
    arr = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha * 255, 0, 255)]).round().astype(np.uint8)
    Image.fromarray(arr, "RGBA").save(path, "WEBP", quality=90, alpha_quality=100, method=6)


def cut(im, region, bg=PAPER):
    rgb, a = colour_to_alpha(im, bg)
    a = a * region
    ys, xs = np.nonzero(a > 0.004)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
    return rgb[y0:y1, x0:x1], a[y0:y1, x0:x1], (x0, y0, x1, y1)


def css_rule(name, box, size):
    x0, y0, x1, y1 = box
    w, h = size
    horiz = f"right: {(w - x1) / w * 100:.2f}%" if x1 >= w - 4 else f"left: {x0 / w * 100:.2f}%"
    vert = f"bottom: {(h - y1) / h * 100:.2f}%" if y1 >= h - 4 else f"top: {y0 / h * 100:.2f}%"
    return (f".art--{name} {{ {horiz}; {vert}; width: {(x1 - x0) / w * 100:.2f}%; "
            f"aspect-ratio: {x1 - x0} / {y1 - y0}; }}")


def ganesh_background(im: np.ndarray):
    """Paint out the printed shloka and the page colour in the rounded corners."""
    h, w, _ = im.shape
    lum = im @ np.array([0.299, 0.587, 0.114])
    x0, y0, x1, y1 = 280, 165, 900, 475
    text = np.zeros((h, w), bool)
    # the om line sits between the top bells, so its box stays narrower
    text[165:290, 300:880] = lum[165:290, 300:880] < 196
    text[290:475, 280:900] = lum[290:475, 280:900] < 196
    text = ndimage.binary_dilation(text, iterations=4)

    rows = np.nonzero(text[:, x0:x1].any(1))[0]
    groups = np.split(rows, np.nonzero(np.diff(rows) > 12)[0] + 1)
    lines = [(int(g.min()), int(g.max())) for g in groups if len(g) > 10]
    cols = np.nonzero(text[y0:y1].any(0))[0]

    corner = ~card_shape(h, w, CORNER_R + 4)
    mask = ((text | corner) * 255).astype(np.uint8)
    bgr = cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_RGB2BGR)
    fixed = cv2.inpaint(bgr, mask, 9, cv2.INPAINT_TELEA).astype(float)

    # Inpainting is smoother than the paper grain around it: add grain of the same
    # strength, measured in a ring around the text.
    near = ndimage.binary_dilation(text, iterations=30) & ~ndimage.binary_dilation(text, iterations=8)
    near[:, :x0 - 20] = False
    near[:, x1 + 20:] = False
    hp = bgr.astype(float) - cv2.GaussianBlur(bgr.astype(float), (0, 0), 2)
    std = hp[near].std(axis=0)
    rng = np.random.default_rng(7)
    noise = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 0.7)
    noise = noise / noise.std()
    soft = cv2.GaussianBlur(text.astype(np.float32), (0, 0), 2)
    fixed += noise[..., None] * std[None, None, :] * soft[..., None]
    out = cv2.cvtColor(np.clip(fixed, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB)
    return out, {"lines": lines, "cols": (int(cols.min()), int(cols.max())), "size": (w, h)}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    CSS.parent.mkdir(parents=True, exist_ok=True)
    # Start from an empty art folder so it only ever holds pieces the page uses.
    for old in OUT.glob("*.webp"):
        old.unlink()
    cards = load_cards()
    rules = []

    # 1. Ganesh card background (printed text removed)
    g_rgb, g = ganesh_background(cards["ganesh"])
    gw, gh = g["size"]
    Image.fromarray(g_rgb).save(OUT / "ganesh.webp", "WEBP", quality=86, method=6)
    print("ganesh text lines px:", g["lines"], "cols px:", g["cols"])
    print("   as % of height:", [(round(a / gh * 100, 2), round(b / gh * 100, 2)) for a, b in g["lines"]],
          "cols as % of width:", [round(c / gw * 100, 2) for c in g["cols"]])
    Image.fromarray(g_rgb[330:330 + gw, :]).resize((900, 900), Image.LANCZOS).save(
        SITE / "assets" / "og-image.jpg", "JPEG", quality=84, optimize=True, progressive=True)

    # 2. Corner and edge pieces
    for card, pieces in PIECES.items():
        im = cards[card]
        h, w, _ = im.shape
        lab, objs = ink_labels(im)
        shape = card_shape(h, w)
        for name, seeds in pieces.items():
            region = np.zeros(lab.shape, bool)
            hits = 0
            for i, sl in enumerate(objs):
                if sl is not None and any(bbox_iou(sl_box(sl), s) > 0.5 for s in seeds):
                    region |= lab == i + 1
                    hits += 1
            assert hits, f"no region matched for {card}/{name}"
            rgb, a, box = cut(im, region & shape)
            save_rgba(rgb, a, OUT / f"{name}.webp")
            rules.append(css_rule(name, box, (w, h)))
            print(f"{card:9s} {name:14s} regions={hits} box={box}")

    # 3. (The scroll's monogram is the couple's own emblem: see tools/prepare_emblem.py.)

    # 4. Function cards: one full-size art layer each
    for layer, (card, zone) in FUNCTION_LAYERS.items():
        im = cards[card]
        h, w, _ = im.shape
        lab, objs = ink_labels(im)
        region = np.zeros(lab.shape, bool)
        dropped = 0
        for i, sl in enumerate(objs):
            if sl is None:
                continue
            x0, y0, x1, y1 = sl_box(sl)
            if x0 >= zone[0] and y0 >= zone[1] and x1 <= zone[2] and y1 <= zone[3]:
                dropped += 1
            else:
                region |= lab == i + 1
        rgb, a = colour_to_alpha(im, PAPER)
        save_rgba(rgb, a * (region & card_shape(h, w)), OUT / f"fn-{layer}.webp")
        print(f"function {layer:8s} from {card:9s} size={w}x{h} text regions dropped={dropped}")

    header = ("/* Generated by tools/extract_art.py from the reference PDF. Do not edit by hand.\n"
              "   Positions are percentages of the card, measured from the PDF. */\n")
    CSS.write_text(header + "\n".join(rules) + "\n")
    print("wrote", CSS.relative_to(ROOT))


if __name__ == "__main__":
    main()
