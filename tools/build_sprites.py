import os, sys
import numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
_open = Image.open
def soft(path):
    """The shadow catcher's soft shadow fades out before the frame edge, so it never ends in a straight line."""
    im = _open(path).convert('RGBA'); a = np.asarray(im).astype(np.float32)
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]
    r = np.hypot((x + .5) / w - .5, (y + .5) / h - .5) / .5
    m = np.clip((0.98 - r) / 0.22, 0, 1); m = m * m * (3 - 2 * m)
    a[..., 3] *= m
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA')
Image.open = soft
os.makedirs(dst, exist_ok=True)
# contact sheet for checking
frames = []
for f in ('bronze', 'gold'):
    for i in (0, 6, 12, 18, 24):
        frames.append(Image.open(os.path.join(src, f'knob-{f}-{i:02d}.png')))
    for i in (0, 8, 16):
        frames.append(Image.open(os.path.join(src, f'toggle-{f}-{i:02d}.png')).resize((480, 480)))
W = 480
sheet = Image.new('RGBA', (W * 8, W * 2), (235, 235, 232, 255))
for k, im in enumerate(frames):
    sheet.alpha_composite(im.convert('RGBA'), ((k % 8) * W, (k // 8) * W))
dark = Image.new('RGBA', sheet.size, (14, 14, 14, 255))
for k, im in enumerate(frames):
    dark.alpha_composite(im.convert('RGBA'), ((k % 8) * W, (k // 8) * W))
both = Image.new('RGBA', (W * 8, W * 4))
both.paste(sheet, (0, 0)); both.paste(dark, (0, W * 2))
both.convert('RGB').resize((W * 4, W * 2)).save(os.path.join(dst, 'contact.jpg'), quality=85)
# sprite sheets: knob 5x5 at 320 px per frame, toggle 17 frames in a row at 288
for f in ('bronze', 'gold'):
    S = 320
    sp = Image.new('RGBA', (S * 5, S * 5))
    for i in range(25):
        im = Image.open(os.path.join(src, f'knob-{f}-{i:02d}.png')).convert('RGBA').resize((S, S), Image.LANCZOS)
        sp.alpha_composite(im, ((i % 5) * S, (i // 5) * S))
    sp.save(os.path.join(dst, f'knob-{f}.webp'), quality=88, method=6)
    T, N = 288, 17
    sp = Image.new('RGBA', (T * N, T))
    for i in range(N):
        im = Image.open(os.path.join(src, f'toggle-{f}-{i:02d}.png')).convert('RGBA').resize((T, T), Image.LANCZOS)
        sp.alpha_composite(im, (i * T, 0))
    sp.save(os.path.join(dst, f'toggle-{f}.webp'), quality=88, method=6)
for n in os.listdir(dst):
    print(n, os.path.getsize(os.path.join(dst, n)))
