from PIL import Image
import numpy as np, glob, os
for f in sorted(glob.glob("reference/extracted/c*.jpeg")):
    im = np.asarray(Image.open(f).convert("RGB")).astype(int)
    h, w, _ = im.shape
    key = (im[..., 0] // 2) * 65536 + (im[..., 1] // 2) * 256 + (im[..., 2] // 2)
    counts = np.bincount(key.ravel())
    k = counts.argmax()
    mode = np.array([(k // 65536) * 2, ((k // 256) % 256) * 2, (k % 256) * 2])
    d = np.abs(im - mode).sum(-1)
    flat = (d < 12).mean()
    corners = [tuple(int(v) for v in im[2, 2]), tuple(int(v) for v in im[2, w-3]), tuple(int(v) for v in im[h-3, 2]), tuple(int(v) for v in im[h-3, w-3])]
    print(f"{os.path.basename(f):24s} {w}x{h} mode={tuple(int(v) for v in mode)} near-mode={flat:.2f} corners={corners}", flush=True)
