"""From the Cycles renders of the CAD parts (tools/blender_cad.py) to the pictures the app loads, and their measures.

Usage: python build_cad_assets.py <renders_dir> <assets/img/cad> <src/ui/cad.json>
- the two bezels are cut to their main ring (START, D N A): the second seat of each bezel carries the suspension
  selector, which the app does not read;
- the seats of the climate plate are found as the holes of its picture, so knobs and levers sit on them by measure;
- the A/C lever becomes one row of 17 frames.
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
src, dst, meta_path = sys.argv[1:4]; os.makedirs(dst, exist_ok=True)
sizes = json.load(open(os.path.join(src, 'sizes.json'))); PX = sizes['px_per_mm']; meta = {'pxPerMm': PX}

def holes(im):
    """Enclosed transparent regions of a picture: (area, cx, cy, equivalent radius), largest first."""
    a = np.array(im)[:, :, 3] < 128; lab, n = ndimage.label(a); out = []
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if xs.min() == 0 or ys.min() == 0 or xs.max() == a.shape[1] - 1 or ys.max() == a.shape[0] - 1: continue
        # a seat is round: its area fills the circle of its own width (an engraved arc, which also lets the
        # background through, fills a small part of it and is left out)
        d = max(xs.max() - xs.min(), ys.max() - ys.min()) + 1
        if len(xs) < 0.7 * np.pi * (d / 2) ** 2: continue
        out.append((len(xs), float(xs.mean()), float(ys.mean()), float((len(xs) / np.pi) ** 0.5)))
    return sorted(out, reverse=True)

def save(im, name, q=90): im.save(os.path.join(dst, name + '.webp'), quality=q, method=6)

for f in ('bronze', 'gold'):
    for part in ('start-bezel', 'dna-bezel'):
        im = Image.open(os.path.join(src, f'{part}-{f}.png')).convert('RGBA')
        _, cx, cy, hr = holes(im)[0]
        x0, y0, x1, y1 = im.getbbox(); r = min(cx - x0, cy - y0, x1 - cx, y1 - cy) - 1
        S = 4; mask = Image.new('L', (im.width * S, im.height * S), 0)
        ImageDraw.Draw(mask).ellipse(((cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S), fill=255)
        mask = mask.resize(im.size, Image.LANCZOS); a = np.minimum(np.array(im)[:, :, 3], np.array(mask))
        im.putalpha(Image.fromarray(a)); R = int(round(r)) + 1
        save(im.crop((int(round(cx)) - R, int(round(cy)) - R, int(round(cx)) + R, int(round(cy)) + R)), f'{part}-{f}')
        meta[part] = {'mm': round(2 * R / PX, 2), 'hole': round(2 * hr / (2 * R), 4)}
    for part in ('manettino', 'knob-temp', 'knob-fan'):
        im = Image.open(os.path.join(src, f'{part}-{f}.png')).convert('RGBA'); save(im, f'{part}-{f}')
        meta[part] = {'mm': round(im.width / PX, 2)}
    plate = Image.open(os.path.join(src, f'hvac-plate-{f}.png')).convert('RGBA'); x0, y0, x1, y1 = plate.getbbox(); plate = plate.crop((x0, y0, x1, y1))
    hs = [h for h in holes(plate) if h[3] * 2 / PX > 6]  # the four seats; the screw holes are smaller
    hs = sorted(hs[:4], key=lambda h: h[1])
    meta['plate'] = {'mm': [round(plate.width / PX, 2), round(plate.height / PX, 2)],
                     'seats': [{'x': round(h[1] / plate.width, 4), 'y': round(h[2] / plate.height, 4), 'mm': round(2 * h[3] / PX, 2)} for h in hs]}
    save(plate, f'hvac-plate-{f}', 88)
    T = Image.open(os.path.join(src, f'lever-ac-{f}-00.png')).width
    sheet = Image.new('RGBA', (T * 17, T), (0, 0, 0, 0))
    for i in range(17): sheet.paste(Image.open(os.path.join(src, f'lever-ac-{f}-{i:02d}.png')).convert('RGBA'), (i * T, 0))
    save(sheet, f'lever-ac-{f}', 88); save(Image.open(os.path.join(src, f'lever-demist-{f}.png')).convert('RGBA'), f'lever-demist-{f}', 88)
    meta['lever'] = {'mm': round(T / PX, 2), 'frames': 17}
for s in ('off', 'on'):
    im = Image.open(os.path.join(src, f'start-button-{s}.png')).convert('RGBA'); save(im, f'start-button-{s}'); meta['start-button'] = {'mm': round(im.width / PX, 2)}
json.dump(meta, open(meta_path, 'w'), indent=1); print(json.dumps(meta))
