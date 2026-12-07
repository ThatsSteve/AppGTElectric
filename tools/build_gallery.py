"""Opening photographs (front three-quarter, 4:3) and the photo gallery of each car, from Totem's archive.
Crops never cut the bodywork; the gallery keeps each photograph whole (only resized).
Run:  python -I build_gallery.py <Totem repo root> <out dir: assets/img>"""
import os, sys
from PIL import Image, ImageOps

root, out = sys.argv[1], sys.argv[2]
AM = os.path.join(root, 'app', 'foto-gt-electric', '01 Amelie')
ZE = os.path.join(root, 'USB Totem', 'Totem Automobili', 'Media', 'Fotografi', 'Lorenzo Marzola', 'GTE17 @ Treviso', 'PS')

def load(p):
    im = Image.open(p); return ImageOps.exif_transpose(im).convert('RGB')

def crop(src, dst, cx, cy, wf, ratio=4 / 3, width=1600):
    """A crop centred on (cx, cy) as fractions of the photograph, wf of its width wide."""
    im = load(src); W, H = im.size
    w = W * wf; h = w / ratio
    x0 = min(max(0, cx * W - w / 2), W - w); y0 = min(max(0, cy * H - h / 2), H - h)
    im = im.crop((round(x0), round(y0), round(x0 + w), round(y0 + h))).resize((width, round(width / ratio)), Image.LANCZOS)
    im.save(dst, quality=84, optimize=True, progressive=True); print(dst, im.size)

def whole(src, dst, long=1400):
    im = load(src); im.thumbnail((long, long), Image.LANCZOS)
    im.save(dst, quality=80, optimize=True, progressive=True); print(dst, im.size)

# opening: front three-quarter views
crop(os.path.join(AM, '_DSC1607.jpg'), os.path.join(out, 'open-amelie.jpg'), 0.5, 0.62, 1.0)
crop(os.path.join(ZE, 'F2.jpg'), os.path.join(out, 'open-zeal01.jpg'), 0.49, 0.575, 0.78)

g = os.path.join(out, 'gallery'); os.makedirs(g, exist_ok=True)
GALLERY = {
    'amelie': [(AM, n) for n in ('_DSC1662', '_DSC1635', '_DSC1701', '_DSC1594', '_DSC1475', '_DSC1507', '_DSC1704', '_DSC1493')],
    'zeal01': [(ZE, n) for n in ('F5', 'F33', 'F6', 'F34', 'F12', 'F13', 'F38', 'F20')],
}
for car, items in GALLERY.items():
    for i, (d, n) in enumerate(items, 1):
        whole(os.path.join(d, n + '.jpg'), os.path.join(g, f'{car}-{i}.jpg'))
