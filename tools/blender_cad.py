"""Totem GT Electric owner app: the car's own controls rendered from Totem's CAD parts (app/cad/comandi/*.step).

The STEP files are meshed with gmsh (app/cad/convert.py -> STL), then rendered here in Cycles, straight on
(orthographic), under a soft studio light, in neutral satin aluminium: a dark set for the dark theme and a light
set for the light theme, so the parts belong to the black, grey and white frame of the app.
No generative AI: every picture is the geometry of the part.

Every picture is rendered at the same scale (PX_PER_MM), so the app can lay a knob or a lever on its plate by
the millimetres of the drawing. Output (PNG with alpha, in <out_dir>):
  start-bezel-<finish>      M302005043, the START ring of the bezel
  start-button-off / -on    'tasto start fuoco', the flame button, unlit and lit (its own red, from the file)
  dna-bezel-<finish>        M302005044, the D N A ring of the bezel
  manettino-<finish>        M302005020, the drive mode selector, pointer up (the app turns it)
  hvac-plate-<finish>       M302005021, the climate plate, whole
  knob-temp-<finish>        M302005030, pointer up
  knob-fan-<finish>         M302005029, pointer up
  lever-ac-<finish>-NN      M302005025 in 17 positions, On (up) to Off (down)
  lever-demist-<finish>     M302005024 at rest
  seats.json                where the seats of the plate are, in pixels of the plate picture

Run:  blender -b -P blender_cad.py -- <mesh_dir> <out_dir> [samples] [all|test]
"""
import bpy, math, os, sys, json
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.dirname(__file__))
argv = sys.argv[sys.argv.index('--') + 1:]
MESH, OUT = argv[0], argv[1]
SAMPLES = int(argv[2]) if len(argv) > 2 else 96
WHAT = argv[3] if len(argv) > 3 else 'all'
sys.argv = sys.argv[:sys.argv.index('--') + 1] + [OUT, str(SAMPLES), 'none']
import blender_controls as bc  # helpers and the finishes; 'none' renders nothing on import
os.makedirs(OUT, exist_ok=True)
PX_PER_MM = 7.0
# linear base colours of satin aluminium: (parts that are touched, the plate under them)
TONE = {'dark': ((0.36, 0.36, 0.355), (0.045, 0.045, 0.045)), 'light': ((0.80, 0.80, 0.79), (0.50, 0.50, 0.495))}

def load(name, front, up, pca=False, flip=False, spin=0):
    """Import an STL and turn it so its front looks at the camera (+Z) and its top is +Y, centred on the origin."""
    bpy.ops.wm.stl_import(filepath=os.path.join(MESH, name + '.stl')); o = bpy.context.selected_objects[0]
    bpy.ops.object.shade_auto_smooth(angle=math.radians(32))
    co = np.array([v.co[:] for v in o.data.vertices])
    if pca:  # a plate lying at an angle in the car: its normal is the direction of least spread, its length the greatest
        c = co.mean(0); w, v = np.linalg.eigh(np.cov((co - c).T)); n = v[:, 0]; x = v[:, 2]
        if np.dot(n, front) < 0: n = -n
        if np.dot(x, up) < 0: x = -x
        y = np.cross(n, x)
        R = Matrix((tuple(x), tuple(y), tuple(n)))
    else:
        f, u = Vector(front), Vector(up); R = Matrix((tuple(u.cross(f)), tuple(u), tuple(f)))
    if flip: R = Matrix.Rotation(math.pi, 3, 'Y') @ R
    if spin: R = Matrix.Rotation(math.radians(spin), 3, 'Z') @ R
    o.data.transform(R.to_4x4())
    return o

def centre(o, on_axis=False):
    co = np.array([v.co[:] for v in o.data.vertices]); lo, hi = co.min(0), co.max(0)
    c = (lo + hi) / 2
    if on_axis: c[0] = c[1] = 0  # a part that turns keeps its own axis
    o.data.transform(Matrix.Translation((-c[0], -c[1], -hi[2])))  # front face at z = 0
    return (hi - lo)

def shot(path, w_mm, h_mm):
    sc = bpy.context.scene
    sc.render.resolution_x = int(round(w_mm * PX_PER_MM)); sc.render.resolution_y = int(round(h_mm * PX_PER_MM))
    cam = sc.camera; cam.data.ortho_scale = max(w_mm, h_mm); cam.data.clip_end = 2000; cam.location = (0, 0, 500)
    bc.render(os.path.join(OUT, path + '.png'))

def stage():
    sc = bc.reset(); bc.world(0.85); bc.camera(1)
    bc.area('key', (-90, 150, 300), 420, 5e5); bc.area('fill', (200, -80, 240), 420, 2.5e5)
    return sc

def one(name, out, mat, front, up, margin=1.5, on_axis=False, **kw):
    stage(); o = load(name, front, up, **kw); o.data.materials.append(mat()); size = centre(o, on_axis)
    w = (2 * max(abs(v.co.x) for v in o.data.vertices) if on_axis else size[0]) + 2 * margin
    h = (2 * max(abs(v.co.y) for v in o.data.vertices) if on_axis else size[1]) + 2 * margin
    if on_axis: w = h = max(w, h)
    shot(out, w, h); return o, (w, h)

FIN = ['dark'] if WHAT == 'test' else list(TONE)
info = {'px_per_mm': PX_PER_MM}
for f in FIN:
    satin = lambda: bc.metal('m', TONE[f][0], 0.42)
    brushed = lambda: bc.metal('mb', TONE[f][0], 0.4, 0.45, radial=True)
    dark = lambda: bc.metal('md', TONE[f][1], 0.5)
    _, info['start-bezel'] = one('m302005043-mostrina-unica-start-sosp-ant', f'start-bezel-{f}', satin, (0, -1, 0), (0, 0, 1))
    _, info['dna-bezel'] = one('m302005044-mostrina-unica-dna-sosp-post', f'dna-bezel-{f}', satin, (0, -1, 0), (0, 0, 1))
    _, info['manettino'] = one('m302005020-tasto-manettino-dna', f'manettino-{f}', brushed, (1, 0, 0), (0, 0, 1), on_axis=True)
    _, info['knob-temp'] = one('m302005030-manopola-comando-ac', f'knob-temp-{f}', brushed, (1, 0, 0), (0, 0, 1), on_axis=True)
    _, info['knob-fan'] = one('m302005029-manopola-ventola-ac', f'knob-fan-{f}', brushed, (1, 0, 0), (0, 0, 1), on_axis=True)
    _, info['hvac-plate'] = one('m302005021-mostrina-comandi-hvac-nuova', f'hvac-plate-{f}', dark, (1, 0, 0), (0, 1, 0), margin=1, pca=True)
    # the levers: the body stands towards the camera and tips about its foot, up for On and down for Off
    for name, out, frames in (('m302005025-tasto-switch-tondo-ac', f'lever-ac-{f}', 17), ('m302005024-tasto-switch-tondo-sbrinamento', f'lever-demist-{f}', 1)):
        stage(); o = load(name, (0, 0, 1), (0, 1, 0)); o.data.materials.append(satin())
        co = np.array([v.co[:] for v in o.data.vertices]); o.data.transform(Matrix.Translation((-(co[:, 0].min() + co[:, 0].max()) / 2, -(co[:, 1].min() + co[:, 1].max()) / 2, -co[:, 2].min())))
        piv = bpy.data.objects.new('piv', None); bpy.context.collection.objects.link(piv); o.parent = piv
        for i in range(frames):
            tilt = (14 - 1.75 * i) if frames > 1 else -14  # 14 degrees up (On) ... 14 down (Off)
            if WHAT == 'test' and i not in (0, 16): continue
            piv.rotation_euler = (math.radians(-tilt), 0, 0)
            shot(out + (f'-{i:02d}' if frames > 1 else ''), 30, 30)
    info['lever'] = (30, 30)
# the start button keeps its own red, unlit and lit
for state, col, emit in (('off', (0.03, 0.03, 0.03), 0), ('on', (0.5, 0.03, 0.018), 0.3)):
    stage(); o = load('tasto-start-fuoco', (0, 0, 1), (0, 1, 0))
    m = bc.enamel('red', col, 0.28); p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Emission Color'].default_value = (0.9, 0.06, 0.03, 1); p.inputs['Emission Strength'].default_value = emit
    o.data.materials.append(m); size = centre(o); shot(f'start-button-{state}', size[0] + 1, size[1] + 1)
    info['start-button'] = (float(size[0] + 1), float(size[1] + 1))
json.dump({k: ([float(x) for x in v] if isinstance(v, tuple) else v) for k, v in info.items()}, open(os.path.join(OUT, 'sizes.json'), 'w'), indent=1)
print('done')
