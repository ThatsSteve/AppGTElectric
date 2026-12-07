"""Top views of the cars, turned so the front points up, trimmed to the car, plus a carbon twill tile."""
import os, sys
import numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
for car in ('amelie', 'zeal01'):
    im = Image.open(os.path.join(src, f'top-{car}.webp')).convert('RGBA')
    print(car, im.size)
    im = im.rotate(-90, expand=True)  # front (left) to the top
    bb = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox(); print(' bbox', bb)
    im = im.crop(bb)
    w, h = im.size; pad = int(h * 0.02)
    out = Image.new('RGBA', (w + 2 * pad, h + 2 * pad)); out.alpha_composite(im, (pad, pad))
    out.save(os.path.join(dst, f'top-{car}.webp'), quality=90, method=6); print(' out', out.size)

# carbon fibre: 2x2 twill, each tow a band of fine fibres with a soft sheen across it
def twill(base, hi, lo, n=4, tow=24, size=None):
    S = n * tow
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    cx, cy = (x // tow).astype(int), (y // tow).astype(int)
    k = (cx - cy) % 4
    over = k < 2  # 2x2 twill: each tow floats over two and under two, stepping one each row
    u = (x % tow) / tow; v = (y % tow) / tow
    # warp tows (vertical fibres) where over, weft (horizontal) elsewhere; each float is two cells long
    across = np.where(over, u, v)
    along = np.where(over, ((1 - k) + v) / 2, ((k - 2) + u) / 2)
    sheen = np.sin(np.pi * across) ** 0.7                       # round tow
    light = np.where(over, 1.0, 0.62)                           # warp catches more light than weft
    edge = np.clip(np.minimum(along, 1 - along) * 9, 0, 1) ** 0.6  # dark where the tow dives under
    t = sheen * light * edge
    col = lo[None, None, :] + (hi - lo)[None, None, :] * t[..., None]
    col = col * 0 + base[None, None, :] + (col - base[None, None, :])
    return Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), 'RGB')

for name, base, hi, lo in (('dark', (16, 16, 16), (44, 44, 46), (10, 10, 10)), ('light', (222, 222, 218), (240, 240, 237), (206, 206, 202))):
    t = twill(np.array(base, np.float32), np.array(hi, np.float32), np.array(lo, np.float32), tow=10)
    t.save(os.path.join(dst, f'carbon-{name}.png'), optimize=True)
    Image.fromarray(np.tile(np.asarray(t), (4, 4, 1))).save(os.path.join(dst, f'carbon-{name}-preview.png'))
print('ok')
