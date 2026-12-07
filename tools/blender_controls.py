"""Totem GT Electric owner app: the climate knob and the dashboard toggle, modelled and rendered in Blender (Cycles).

Geometry from Totem's own CAD parts (GT Series/Brochure/Media Nuove Brochure/Componenti CAD):
  058 comando-hvac-indicatore  disc with a stepped inner ring, tapered lever with an engraved triangle
  051 mostrina-hvac            toggle seats with knurled nuts, printed OFF arcs
  052-055 tasto-switch         knurled bodies
Finishes sampled from photographs of the cars: copper bronze (Amelie), light bronze (Zeal01).
Fixed studio light, camera straight on (orthographic): the knob is rendered at every detent of the
temperature scale (16 to 28 °C in half degrees = 25 positions, 11.25° apart) so highlights stay where the
light is while the knob turns; the toggle is rendered in 9 positions of its lever, from On (up) to Off (down).

Run:  blender -b -P blender_controls.py -- <out_dir> [samples]
No generative AI."""
import bpy, bmesh, math, os, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.join(os.path.dirname(__file__), 'renders')
SAMPLES = int(argv[1]) if len(argv) > 1 else 96
os.makedirs(OUT, exist_ok=True)

FINISH = {  # linear base colours of satin metal
    'bronze': (0.305, 0.150, 0.088),
    'gold': (0.552, 0.372, 0.170),
}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    try:
        sc.cycles.device = 'GPU'
        prefs = bpy.context.preferences.addons['cycles'].preferences
        prefs.get_devices()
        for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
            try:
                prefs.compute_device_type = t
                if any(d.type == t for d in prefs.devices):
                    for d in prefs.devices: d.use = True
                    break
            except Exception:
                pass
        else:
            sc.cycles.device = 'CPU'
    except Exception:
        sc.cycles.device = 'CPU'
    return sc

def world(strength=0.55):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes['Background']
    env = nt.nodes.new('ShaderNodeTexEnvironment')
    path = os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles', 'studiolights', 'world', 'studio.exr')
    env.image = bpy.data.images.load(path)
    mapping = nt.nodes.new('ShaderNodeMapping'); coord = nt.nodes.new('ShaderNodeTexCoord')
    mapping.inputs['Rotation'].default_value[2] = math.radians(140)
    nt.links.new(coord.outputs['Generated'], mapping.inputs['Vector'])
    nt.links.new(mapping.outputs['Vector'], env.inputs['Vector'])
    nt.links.new(env.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength

def area(name, loc, size, energy, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA'); d.size = size; d.energy = energy; d.color = color
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o

def camera(half):
    d = bpy.data.cameras.new('cam'); d.type = 'ORTHO'; d.ortho_scale = 2 * half
    o = bpy.data.objects.new('cam', d); bpy.context.collection.objects.link(o)
    o.location = (0, 0, 20); bpy.context.scene.camera = o

def metal(name, col, rough=0.3, aniso=0.0, radial=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Metallic'].default_value = 1.0
    p.inputs['Roughness'].default_value = rough
    if aniso:
        p.inputs['Anisotropic'].default_value = aniso
        if radial:
            t = m.node_tree.nodes.new('ShaderNodeTangent'); t.direction_type = 'RADIAL'; t.axis = 'Z'
            m.node_tree.links.new(t.outputs['Tangent'], p.inputs['Tangent'])
    return m

def enamel(name, col=(0.01, 0.01, 0.01), rough=0.35):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = rough
    return m

def catcher(size=8):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, 0))
    o = bpy.context.object; o.is_shadow_catcher = True
    return o

def bevel(o, w, seg=5, angle=40):
    b = o.modifiers.new('bevel', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(angle)
    o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    return o

def prism(name, outline, z0, z1):
    """Extrude a closed 2D outline [(x, y)...] from z0 to z1."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    vs = [bm.verts.new((x, y, z0)) for x, y in outline]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]: v.co.z = z1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return o

def capsule_outline(y_top, r_top, y_bot, r_bot, n=28):
    """Tapered capsule: circle of r_top at y_top, circle of r_bot at y_bot, tangent sides."""
    pts = []
    for i in range(n + 1):  # top half circle, from right to left
        a = math.pi * i / n
        pts.append((r_top * math.cos(a), y_top + r_top * math.sin(a)))
    for i in range(n + 1):  # bottom half circle, from left to right
        a = math.pi + math.pi * i / n
        pts.append((r_bot * math.cos(a), y_bot + r_bot * math.sin(a)))
    return pts

def cyl(name, r, z0, z1, verts=128):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=z1 - z0, location=(0, 0, (z0 + z1) / 2))
    o = bpy.context.object; o.name = name
    bpy.ops.object.shade_smooth()
    return o

def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

# ---------------- the knob ----------------
def knob(finish, size=480):
    sc = reset(); world(0.6)
    sc.render.resolution_x = sc.render.resolution_y = size
    camera(1.42)
    area('key', (-3.2, 4.2, 6.5), 4.0, 900)
    area('fill', (4.5, -1.5, 4.0), 3.0, 260, (1.0, 0.95, 0.9))
    area('rim', (0.5, -5.0, 2.0), 2.0, 300)
    catcher()
    m = metal('m', FINISH[finish], 0.32, 0.55, radial=True)
    ml = metal('ml', FINISH[finish], 0.26)
    black = enamel('enamel')
    disc = bevel(cyl('disc', 0.96, 0.0, 0.30), 0.07, 6)
    step = bevel(cyl('step', 0.78, 0.25, 0.33), 0.025, 4)
    for o in (disc, step): o.data.materials.append(m)
    lever = prism('lever', capsule_outline(1.0, 0.245, -0.70, 0.15), 0.30, 0.62)
    for v in lever.data.vertices:  # the lever rises towards its tip, as on the part
        if v.co.z > 0.5: v.co.z += 0.06 * (v.co.y + 0.7) / 1.7
    bevel(lever, 0.06, 6, 30); lever.data.materials.append(ml)
    bpy.context.view_layer.objects.active = lever; bpy.ops.object.shade_smooth()
    tri = prism('tri', [(0, 0.66), (-0.12, 0.98), (0.12, 0.98)], 0.0, 0.004)
    tri.location.z = 0.62 + 0.06 * (0.98 + 0.7) / 1.7 - 0.001; tri.data.materials.append(black)
    pivot = bpy.data.objects.new('pivot', None); bpy.context.collection.objects.link(pivot)
    for o in (disc, step, lever, tri): o.parent = pivot
    for i in (range(25) if what != 'test' else (12, 20)):
        angle = -135 + i * 11.25
        pivot.rotation_euler = (0, 0, math.radians(-angle))
        render(os.path.join(OUT, f'knob-{finish}-{i:02d}.png'))

# ---------------- the toggle ----------------
def toggle(finish, size=384):
    sc = reset(); world(0.6)
    sc.render.resolution_x = sc.render.resolution_y = size
    camera(1.25)
    area('key', (-3.0, 4.0, 6.0), 3.5, 700)
    area('fill', (4.0, -1.0, 4.0), 2.5, 220, (1.0, 0.95, 0.9))
    catcher()
    m = metal('m', FINISH[finish], 0.3)
    mk = metal('mk', FINISH[finish], 0.38, 0.5, radial=True)
    # knurled nut: a star outline with 40 teeth, beveled
    teeth, ro, ri = 40, 0.86, 0.80
    pts = []
    for i in range(teeth * 2):
        a = 2 * math.pi * i / (teeth * 2); r = ro if i % 2 == 0 else ri
        pts.append((r * math.cos(a), r * math.sin(a)))
    nut = prism('nut', pts, 0.0, 0.22); bevel(nut, 0.02, 2, 30); nut.data.materials.append(mk)
    face = bevel(cyl('face', 0.66, 0.18, 0.26), 0.03, 4); face.data.materials.append(mk)
    bush = bevel(cyl('bush', 0.34, 0.2, 0.44, 64), 0.04, 4); bush.data.materials.append(m)
    hole = cyl('hole', 0.2, 0.40, 0.45, 48); hole.data.materials.append(enamel('dark', (0.02, 0.02, 0.02), 0.6))
    # bat lever: a tapered stem with a ball tip, pivoting about the X axis at the bushing
    pivot = bpy.data.objects.new('pivot', None); bpy.context.collection.objects.link(pivot); pivot.location = (0, 0, 0.42)
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.16, radius2=0.11, depth=1.0, location=(0, 0, 0.5))
    stem = bpy.context.object; bpy.ops.object.shade_smooth(); stem.data.materials.append(m)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.21, location=(0, 0, 1.04))
    ball = bpy.context.object; ball.scale = (1, 1, 0.9); bpy.ops.object.shade_smooth(); ball.data.materials.append(m)
    for o in (stem, ball): o.parent = pivot
    for i, tilt in enumerate([40 - 5 * k for k in range(17)]):  # 40 (On, up) ... -40 (Off, down), 5 degrees apart
        if what == 'test' and i not in (0, 16): continue
        pivot.rotation_euler = (math.radians(-tilt), 0, 0)
        render(os.path.join(OUT, f'toggle-{finish}-{i:02d}.png'))

what = argv[2] if len(argv) > 2 else 'all'
for f in (FINISH if what != 'test' else ['bronze']):
    if what in ('all', 'knob', 'test'): knob(f)
    if what in ('all', 'toggle', 'test'): toggle(f)
print('done')
