import sys, os, shutil
from PIL import Image, ImageOps
F, IMG, CTRL = sys.argv[1], sys.argv[2], sys.argv[3]

def find(must, sub, name):
    for d, _, fs in os.walk(F):
        dl = d.lower()
        if must in dl and dl.endswith(sub) and name in fs:
            return os.path.join(d, name)
    raise SystemExit('missing ' + name)

def out(src, dst, crop=None, width=1200, q=82):
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    w, h = im.size
    if crop: im = im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(os.path.join(IMG, dst), quality=q, optimize=True, progressive=True)
    print(dst, im.size, os.path.getsize(os.path.join(IMG, dst)) // 1024, 'KB')

out(find('amelie', 'post 3', '23.jpg'), 'hero-amelie.jpg')
out(find('gte17', 'ps', 'F14.jpg'), 'hero-zeal01.jpg', (0, 0.12, 1, 1))
out(find('amelie', 'post 3', '21.jpg'), 'interior-amelie.jpg', width=1000)
out(find('gte17', 'ps', 'F29.jpg'), 'interior-zeal01.jpg', (0, 0.08, 1, 0.08 + 5000 / 6000), width=1000)

logo = Image.open(r'C:\Users\yscuo\Desktop\Totem\GT Series\Brochure\Media Nuove Brochure\Loghi\gte-logo-white.png').convert('RGBA')
logo = logo.crop(logo.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
logo = logo.resize((1200, round(logo.height * 1200 / logo.width)), Image.LANCZOS)
logo.save(os.path.join(IMG, 'gte-logo-white.png'), optimize=True)
print('logo', logo.size)
for f in os.listdir(CTRL):
    if f.endswith('.webp'): shutil.copy(os.path.join(CTRL, f), os.path.join(IMG, f))
print('controls copied')

