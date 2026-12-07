"""Frontal renders of the GT Electric controls, from the geometry of Totem's CAD parts
(Componenti_CAD_058 comando-hvac-indicatore, 051 mostrina-hvac, 052-055 tasti switch) and the
satin metal finishes seen on the cars (Amelie: copper bronze; Zeal01: light bronze).
Orthographic view, light from the upper left, transparent background. No generative AI."""
import sys, os
import numpy as np
from PIL import Image

OUT = sys.argv[1]
SS = 2  # supersampling

FINISH = {
    # albedo (sRGB 0-255) sampled from the photographs of each car's satin parts
    'bronze': np.array([150, 104, 80]) / 255.0,   # Amelie: tunnel buttons, gear plate
    'gold': np.array([196, 160, 112]) / 255.0,    # Zeal01: wheels, mirrors, dash knobs
}

def grid(n):
    y, x = np.mgrid[0:n, 0:n].astype(np.float64)
    x = (x + 0.5) / n * 2 - 1; y = (y + 0.5) / n * 2 - 1
    return x, y

def plateau(d, f, H):
    """d: signed distance (negative inside). Rounded edge of radius f, flat top at height H."""
    t = np.clip((d + f) / f, 0, 1)
    return np.where(d < 0, H * np.sqrt(np.clip(1 - t * t, 0, 1)), 0.0)

def env(rx, ry, rz):
    """Synthetic studio: a big softbox upper left, a strip on the right, dark floor."""
    up = np.clip(-ry, -1, 1)
    base = 0.05 + 0.30 * np.clip(up + 0.2, 0, 1) ** 1.8
    box = np.exp(-(((rx + 0.45) / 0.35) ** 2 + ((ry + 0.55) / 0.30) ** 2)) * 1.6
    strip = np.exp(-((rx - 0.70) / 0.10) ** 2) * np.clip(1 - np.abs(ry) * 1.2, 0, 1) * 0.55
    front = np.clip(rz, 0, 1) ** 6 * 0.35
    return base + box + strip + front

def shade(h, alb, mask, n, brush, dark=None, scale=1.0):
    gy, gx = np.gradient(h * n * 0.5 * scale)
    nx, ny, nz = -gx, -gy, np.ones_like(h)
    l = np.sqrt(nx * nx + ny * ny + nz * nz); nx /= l; ny /= l; nz /= l
    # reflect the view vector (0,0,1)
    rx, ry, rz = 2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1
    e = env(rx, ry, rz) * (1 + brush)
    L = np.array([-0.45, -0.6, 0.66]); L /= np.linalg.norm(L)
    diff = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1)
    # ambient occlusion: lower than the blurred neighbourhood
    from PIL import ImageFilter
    him = Image.fromarray(((h - h.min()) / (np.ptp(h) + 1e-9) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(n / 60))
    hb = np.asarray(him).astype(np.float64) / 255 * np.ptp(h) + h.min()
    ao = np.clip(1 - np.clip(hb - h, 0, None) * 9, 0.45, 1)
    col = alb[None, None, :] * (0.10 + 0.45 * diff[..., None]) + alb[None, None, :] * e[..., None] * 0.75 + 0.10 * e[..., None] ** 2
    col *= ao[..., None]
    if dark is not None:
        col = col * (1 - dark[..., None]) + np.array([0.035, 0.03, 0.03])[None, None, :] * (0.6 + 0.6 * diff[..., None]) * dark[..., None]
    col = np.clip(col, 0, 1) ** (1 / 1.12)
    rgba = np.dstack([col, mask])
    return rgba

def save(rgba, n, path):
    im = Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8), 'RGBA')
    im = im.resize((n // SS, n // SS), Image.LANCZOS)
    im.save(path, 'WEBP', quality=92, method=6)

rng = np.random.default_rng(7)

def knob(alb, path, N=720):
    n = N * SS
    x, y = grid(n)
    r = np.hypot(x, y); th = np.arctan2(y, x)
    R = 0.74
    disc = plateau(r - R, 0.07, 0.10) + np.where(r < R, 0.025 * (1 - (r / R) ** 2), 0)
    disc -= 0.012 * np.exp(-((r - 0.60) / 0.012) ** 2) * (r < R)   # the inner ring of the CAD part
    # lever: tapered bar, rounded ends; v runs from the tip (top) to the tail
    u, v = x, y
    v0, v1, w0, w1 = -0.90, 0.62, 0.175, 0.105
    t = np.clip((v - v0) / (v1 - v0), 0, 1)
    hw = w0 + (w1 - w0) * t
    vc = np.clip(v, v0 + w0, v1 - w1)
    hwc = w0 + (w1 - w0) * np.clip((vc - v0) / (v1 - v0), 0, 1)
    d = np.hypot(u, v - vc) - hwc
    lever = plateau(d, 0.05, 0.13) + np.where(d < 0, 0.07 * (1 - t), 0) + np.where(d < 0, 0.012 * (1 - np.clip(np.abs(u) / hw, 0, 1) ** 2), 0)
    h = np.maximum(disc, np.where(d < 0, 0.10 + lever, 0)) + np.where(d < 0, 0, 0)
    h = np.where(d < 0, np.maximum(disc, 0.1 + lever - 0.0), disc)
    # engraved triangle near the tip, pointing to the centre (as on the CAD part and the car)
    tv0, tv1, tw = -0.80, -0.58, 0.085
    inside_tri = (v > tv0) & (v < tv1) & (np.abs(u) < tw * (tv1 - v) / (tv1 - tv0))
    tri = inside_tri.astype(np.float64)
    h = h - tri * 0.01
    mask = ((r < R) | (d < 0)).astype(np.float64)
    # spun finish on the disc (concentric), brushed along the lever
    rings = np.interp(r, np.linspace(0, 1.5, 3000), rng.normal(0, 1, 3000))
    streak = np.interp(u, np.linspace(-1, 1, 4000), rng.normal(0, 1, 4000))
    brush = np.where(d < 0, streak * 0.05, rings * 0.06)
    rgba = shade(h, alb, mask, n, brush, dark=tri * 0.92)
    save(rgba, n, path)

def switch_base(alb, path, N=360):
    n = N * SS
    x, y = grid(n)
    r = np.hypot(x, y); th = np.arctan2(y, x)
    Ro, Ri = 0.92, 0.58
    ring = plateau(r - Ro, 0.06, 0.12) * (r > Ri - 0.02)
    knurl = 0.018 * np.abs(np.sin(30 * th)) * ((r > 0.66) & (r < Ro - 0.05))
    ring = ring - knurl
    bush = plateau(r - 0.50, 0.04, 0.07) * (r < Ri)
    bush -= 0.012 * (np.sin(r * 90) > 0) * ((r > 0.30) & (r < 0.48))   # thread
    h = np.where(r < Ri, bush, ring)
    hole = (r < 0.22).astype(np.float64)
    h = h - hole * 0.05
    mask = (r < Ro).astype(np.float64)
    brush = np.interp(r, np.linspace(0, 1.5, 3000), rng.normal(0, 1, 3000)) * 0.05
    rgba = shade(h, alb, mask, n, brush, dark=hole * 0.95)
    save(rgba, n, path)

def switch_lever(alb, path, N=360):
    """The bat lever seen from the front, pointing up; pivot at the bottom centre of the image."""
    n = N * SS
    x, y = grid(n)              # square canvas; the lever uses the central strip
    u, v = x, (y + 1) / 2 * -1 + 1   # v: 1 at top, 0 at bottom
    v = 1 - (y + 1) / 2         # 1 at the top edge, 0 at the bottom edge
    tip_r, tail_r = 0.20, 0.13
    v_tip, v_tail = 0.80, 0.0
    t = np.clip((v - v_tail) / (v_tip - v_tail), 0, 1)
    hw = tail_r + (tip_r - tail_r) * t ** 1.6
    vc = np.clip(v, v_tail, v_tip)
    hwc = tail_r + (tip_r - tail_r) * ((vc - v_tail) / (v_tip - v_tail)) ** 1.6
    d = np.hypot(u, (v - vc) * 2) - hwc     # x and v have different scales: v spans half as much per pixel
    h = plateau(d, 0.07, 0.16) + np.where(d < 0, 0.03 * (1 - np.clip(np.abs(u) / hw, 0, 1) ** 2) + 0.06 * v, 0)
    mask = (d < 0).astype(np.float64)
    streak = np.interp(u, np.linspace(-1, 1, 4000), rng.normal(0, 1, 4000)) * 0.05
    rgba = shade(h, alb, mask, n, streak)
    save(rgba, n, path)

os.makedirs(OUT, exist_ok=True)
for name, alb in FINISH.items():
    knob(alb, os.path.join(OUT, f'knob-{name}.webp'))
    switch_base(alb, os.path.join(OUT, f'switch-base-{name}.webp'))
    switch_lever(alb, os.path.join(OUT, f'switch-lever-{name}.webp'))
print('ok')

