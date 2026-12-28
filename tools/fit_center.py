"""Crop a render to its drawing and centre it on the background (used for gallery pictures).

    python3 tools/fit_center.py raw/*.jpg   (changes the files in place)"""
# centre the drawing: crop to content and place it on the background with a margin
import sys, numpy as np
from PIL import Image
for f in sys.argv[1:]:
    im = Image.open(f).convert("RGB"); a = np.asarray(im).astype(int)
    bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), axis=0)
    d = np.abs(a - bg).sum(2) > 40
    ys, xs = np.where(d)
    if len(xs) < 50: continue
    x0, x1, y0, y1 = np.percentile(xs, 0.2), np.percentile(xs, 99.8), np.percentile(ys, 0.2), np.percentile(ys, 99.8)
    cx, cy, side = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) / 0.80
    box = (int(cx - side / 2), int(cy - side / 2), int(cx + side / 2), int(cy + side / 2))
    big = Image.new("RGB", (im.width * 3, im.height * 3), tuple(int(v) for v in bg))
    big.paste(im, (im.width, im.height))
    crop = big.crop(tuple(v + im.width if i % 2 == 0 else v + im.height for i, v in enumerate(box))).resize((1080, 1080), Image.LANCZOS)
    crop.save(f, quality=92)
