#!/usr/bin/env python3
"""
Prepare the couple's A & K emblem for the scroll card.

The emblem is used exactly as the couple chose it; only its cream background is made
transparent so the emblem sits on the scroll paper without a visible square. The
background is not perfectly flat (a soft vignette and paper grain), so it is modelled
per pixel (artwork painted out, then blurred) and unmixed pixel by pixel.

Run from the workspace root:
    python tools/prepare_emblem.py
Needs: pillow numpy scipy opencv-python-headless
Reads:  reference/user/Elegant A & K Wedding Emblem.png
Writes: site/assets/emblem.webp
"""
from __future__ import annotations

import pathlib

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / "reference" / "user" / "Elegant A & K Wedding Emblem.png"
OUT = ROOT / "site" / "assets" / "emblem.webp"
MAX_SIDE = 760      # px; the emblem shows at about 120 CSS px, so this covers 3x screens
DEAD = 5.0          # colour levels of paper grain to ignore


def background_model(im: np.ndarray) -> np.ndarray:
    """Smooth estimate of the cream paper under the whole emblem."""
    h, w, _ = im.shape
    corners = np.concatenate([im[:40, :40].reshape(-1, 3), im[:40, -40:].reshape(-1, 3),
                              im[-40:, :40].reshape(-1, 3), im[-40:, -40:].reshape(-1, 3)])
    paper = np.median(corners, axis=0)
    art = np.abs(im - paper).max(-1) > 16
    art = ndimage.binary_dilation(art, iterations=6)
    small = cv2.resize(im.astype(np.float32), (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    mask = cv2.resize(art.astype(np.uint8) * 255, (w // 4, h // 4), interpolation=cv2.INTER_NEAREST)
    filled = cv2.inpaint(np.clip(small, 0, 255).astype(np.uint8), mask, 12, cv2.INPAINT_TELEA).astype(np.float32)
    filled = cv2.GaussianBlur(filled, (0, 0), 6)
    return cv2.resize(filled, (w, h), interpolation=cv2.INTER_CUBIC).astype(float), art


def unmix(im: np.ndarray, bg: np.ndarray):
    """Colour-to-alpha against a per-pixel background."""
    d = im - bg
    d = np.sign(d) * np.maximum(np.abs(d) - DEAD, 0)
    p = np.clip((bg + d) / 255.0, 0, 1)
    b = np.clip(bg / 255.0, 1e-3, 1 - 1e-3)
    a_hi = np.where(p > b, (p - b) / (1 - b), 0)
    a_lo = np.where(p < b, (b - p) / b, 0)
    a = np.clip(np.maximum(a_hi, a_lo).max(-1), 0, 1)
    f = np.clip((p - (1 - a[..., None]) * b) / np.maximum(a, 1e-6)[..., None], 0, 1)
    return f * 255.0, a


def main():
    im = np.asarray(Image.open(SRC).convert("RGB")).astype(float)
    bg, art = background_model(im)
    rgb, a = unmix(im, bg)
    # keep only what belongs to the emblem (drops stray paper specks far from the artwork)
    near_art = ndimage.binary_dilation(art, iterations=14)
    a = a * near_art
    ys, xs = np.nonzero(a > 0.03)
    pad = 6
    y0, y1 = max(0, ys.min() - pad), min(im.shape[0], ys.max() + 1 + pad)
    x0, x1 = max(0, xs.min() - pad), min(im.shape[1], xs.max() + 1 + pad)
    rgba = np.dstack([rgb[y0:y1, x0:x1], a[y0:y1, x0:x1] * 255]).round().clip(0, 255).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA")
    scale = MAX_SIDE / max(out.size)
    if scale < 1:
        out = out.resize((round(out.width * scale), round(out.height * scale)), Image.LANCZOS)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.save(OUT, "WEBP", quality=90, alpha_quality=100, method=6)
    print(f"source {im.shape[1]}x{im.shape[0]}, crop x {x0}-{x1} y {y0}-{y1}, "
          f"output {out.width}x{out.height} ({OUT.stat().st_size // 1024} KB), aspect {out.width / out.height:.4f}")


if __name__ == "__main__":
    main()
