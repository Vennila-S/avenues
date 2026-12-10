from PIL import Image
from pathlib import Path

src = Path(__file__).resolve().parents[1] / "public" / "brand" / "avenues-logo.jpg"
dst = Path(__file__).resolve().parents[1] / "public" / "brand" / "avenues-wordmark.png"

img = Image.open(src).convert("RGBA")
pixels = img.load()
w, h = img.size

for y in range(h):
    for x in range(w):
        r, g, b, a = pixels[x, y]
        orange_like = (
            r >= 150
            and g >= 40
            and b <= 130
            and r > g
            and (r - b) >= 60
            and g > b - 20
            and not (r > 180 and g < 90 and b < 90 and (r - g) > 90)
            and not (r > 210 and g > 200 and b > 180)
        )
        if orange_like:
            pixels[x, y] = (0, 0, 0, 0)

# Tight crop — equal CSS padding will provide the breathing room
alpha = img.split()[-1]
mask = alpha.point(lambda v: 255 if v > 40 else 0)
bbox = mask.getbbox()
if bbox:
    pad = 4
    left = max(0, bbox[0] - pad)
    top = max(0, bbox[1] - pad)
    right = min(w, bbox[2] + pad)
    bottom = min(h, bbox[3] + pad)
    img = img.crop((left, top, right, bottom))

img.save(dst, "PNG")
print(f"saved {dst} {img.size}")
