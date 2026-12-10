"""Thumbnail 9:16 (2160x3840) for the koi pond video. Usage: [KOI_LANG=en] python3 thumb.py out.png"""
import sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import koi

t = 80.3
img = koi.background()
koi.system(img, t, flow=1, bubbles_on=True, fall=True, uv_on=True, kald_move=True, pump_on=True, sed=0.6, dirty=1)
frame = Image.fromarray(img)
W, H = 2160, 3840
# blurred dark background from the same frame
bg = frame.resize((int(W * 1.6), int(H * 1.6))).crop((int(W * .3), int(H * .3), int(W * .3) + W, int(H * .3) + H))
bg = bg.filter(ImageFilter.GaussianBlur(60))
bg = Image.eval(bg, lambda v: int(v * 0.45))
out = bg.convert('RGB')
# photo card
cx0, cy0, cw, ch = 110, 1180, 1940, 1330
# find the model's bounding box, then fit it (with margin) into the card, padding with the backdrop
diff = np.abs(img.astype(int) - koi.background().astype(int)).sum(2) > 30
ys, xs = np.where(diff)
x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
mx, my = (x0 + x1) / 2, (y0 + y1) / 2
bw, bh = (x1 - x0) * 1.04, (y1 - y0) * 1.08
if bw / bh < cw / ch:
    bw = bh * cw / ch
else:
    bh = bw * ch / cw
pad = 800
bgb = cv2.resize(koi.background(), (W + 2 * pad, H + 2 * pad), interpolation=cv2.INTER_LINEAR).astype(np.float32)
m = cv2.GaussianBlur(cv2.dilate(diff.astype(np.uint8) * 255, np.ones((25, 25), np.uint8)), (41, 41), 0).astype(np.float32)[..., None] / 255
roi = bgb[pad:pad + H, pad:pad + W]
roi[:] = roi * (1 - m) + img * m
big = Image.fromarray(bgb.astype(np.uint8))
crop = big.crop((int(mx - bw / 2 + pad), int(my - bh / 2 + pad), int(mx + bw / 2 + pad), int(my + bh / 2 + pad)))
crop = crop.resize((cw, ch), Image.LANCZOS)
mask = Image.new('L', (cw, ch), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, cw - 1, ch - 1], 70, fill=255)
shadow = Image.new('L', (W, H), 0)
ImageDraw.Draw(shadow).rounded_rectangle([cx0, cy0 + 40, cx0 + cw, cy0 + ch + 40], 70, fill=170)
out.paste((0, 0, 0), (0, 0), shadow.filter(ImageFilter.GaussianBlur(40)))
d = ImageDraw.Draw(out)
d.rounded_rectangle([cx0 - 14, cy0 - 14, cx0 + cw + 14, cy0 + ch + 14], 82, fill=(240, 128, 52))
out.paste(crop, (cx0, cy0), mask)

F = lambda w, s: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', s)
def ctext(txt, y, f, fill, pill=None, pad=(60, 26)):
    l, tp, r, b = d.textbbox((0, 0), txt, font=f)
    w, h = r - l, b - tp
    x = (W - w) / 2
    if pill:
        d.rounded_rectangle([x - pad[0], y - pad[1], x + w + pad[0], y + h + pad[1]], (h + 2 * pad[1]) // 2, fill=pill)
    d.text((x - l, y - tp), txt, font=f, fill=fill)
    return y + h

ctext('ASMR', 560, F('ExtraBold', 86), (255, 255, 255), pill=(240, 128, 52), pad=(54, 22))
if koi.EN:
    ctext('Koi Pond', 720, F('Black', 210), (255, 255, 255))
    ctext('Circulation', 950, F('Black', 210), (240, 128, 52))
    ctext('3×2×1 m pond  ·  4-chamber filter', 2620, F('ExtraBold', 76), (24, 30, 38), pill=(255, 255, 255), pad=(64, 30))
else:
    ctext('Sirkulasi', 720, F('Black', 210), (255, 255, 255))
    ctext('Kolam Koi', 950, F('Black', 210), (240, 128, 52))
    ctext('Kolam 3×2×1 m  ·  filter 4 ruang', 2620, F('ExtraBold', 76), (24, 30, 38), pill=(255, 255, 255), pad=(64, 30))
out.save(sys.argv[1])
print('wrote', sys.argv[1])
