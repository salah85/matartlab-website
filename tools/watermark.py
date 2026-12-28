"""Add the MatArt Lab watermark to new 1080x1080 gallery pictures and write the 540 thumbnails.

    python3 tools/watermark.py raw/my-picture.jpg ...   ->  assets/img/gallery/ + assets/img/thumbs/

Needs Poppins-Medium.ttf (assets/fonts has it, or set POPPINS to its path)."""
# watermark like the existing gallery pictures, then the 540 thumbnail
import sys, os
from PIL import Image, ImageDraw, ImageFont
import os
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = os.environ.get("POPPINS") or next((p for p in (os.path.join(SITE, "assets/fonts/Poppins-Medium.woff"), "/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf") if os.path.exists(p)), "Poppins-Medium.ttf")
logo = Image.open(f"{SITE}/assets/img/logo.png").convert("RGBA").resize((56, 56), Image.LANCZOS)
f1, f2 = ImageFont.truetype(F, 27), ImageFont.truetype(F, 17)
for src in sys.argv[1:]:
    name = os.path.basename(src)
    im = Image.open(src).convert("RGBA")
    lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    # light backgrounds (paper, blueprint) get a dark shadow so the mark stays readable
    sh = (0, 0, 0, 140)
    for dx, dy in ((1, 1), (2, 2)):
        d.text((1050 + dx, 1028 + dy), "MatArt Lab", font=f1, fill=sh, anchor="rs")
        d.text((1050 + dx, 1051 + dy), "matartlab.com", font=f2, fill=sh, anchor="rs")
    d.text((1050, 1028), "MatArt Lab", font=f1, fill=(228, 228, 228, 235), anchor="rs")
    d.text((1050, 1051), "matartlab.com", font=f2, fill=(70, 192, 218, 245), anchor="rs")
    x_logo = 1050 - int(d.textlength("MatArt Lab", font=f1)) - 11 - 56
    lay.alpha_composite(logo, (x_logo, 993))
    out = Image.alpha_composite(im, lay).convert("RGB")
    out.save(f"{SITE}/assets/img/gallery/{name}", quality=88)
    out.resize((540, 540), Image.LANCZOS).save(f"{SITE}/assets/img/thumbs/{name}", quality=85)
    print(name)
