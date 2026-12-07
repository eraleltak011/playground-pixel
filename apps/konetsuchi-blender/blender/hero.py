"""主人公（湯着）— clay figure → 3x3 sprite atlas, same layout as art/visitor.webp.

Run:  blender --background --python blender/hero.py
Atlas: 480x660, cells 160x220. Columns: front / side (facing right) / back.
Rows: idle / step A / step B. Soles sit on y=213 of each cell.

World units are laid out so 1 unit = 100 px in the front view, which keeps the
eyes, shoulders and towel where visitor-motion.js expects them
(eyes ~(63,85)/(96,85), shoulder pivots ~(53,125)/(107,125)).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import clay  # noqa: E402
from clay import blob, cyl, hexrgb, rbox, torus  # noqa: E402

bpy = clay.bpy
from mathutils import Vector  # noqa: E402

CELL_W, CELL_H, SOLE = 160, 220, 213


def px(xp, yp):
    """Front-view pixel -> world (x, z)."""
    return (xp - 80) / 100, (SOLE - yp) / 100


scene = clay.reset_scene()
clay.setup_render(scene, width=CELL_W, height=CELL_H, samples=64)
scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6

C = {
    'skin': clay.clay('skin', hexrgb('#f3c9a2'), bump=0.15, sss=0.25),
    'cheek': clay.clay('cheek', hexrgb('#ef9c8e'), bump=0.05, sss=0.2),
    'hair': clay.clay('hair', hexrgb('#4a2a1e'), rough=0.75, bump=0.22, scale=6),
    'eye': clay.clay('eye', hexrgb('#2b1d18'), rough=0.4, bump=0.0),
    'robe': clay.clay('robe', hexrgb('#423f63'), bump=0.45, scale=16),
    'robe_dark': clay.clay('robe_dark', hexrgb('#34314f'), bump=0.3, scale=16),
    'obi': clay.clay('obi', hexrgb('#e2a232'), bump=0.3, scale=12),
    'towel': clay.clay('towel', hexrgb('#efe3c6'), bump=0.7, scale=22),
    'sandal': clay.clay('sandal', hexrgb('#c98f5c'), bump=0.3),
    'mouth': clay.clay('mouth', hexrgb('#8a4a3a'), bump=0.0),
}


def pivot(name, loc, parent):
    e = bpy.data.objects.new(name, None)
    scene.collection.objects.link(e)
    e.location = loc
    e.parent = parent
    return e


def adopt(parent, *objs):
    for o in objs:
        o.location = Vector(o.location) - parent.matrix_world.translation
        o.parent = parent


root = bpy.data.objects.new('hero', None)
scene.collection.objects.link(root)
bpy.context.view_layer.update()

# ---------------------------------------------------------------- head
hx, hz = px(80, 74)
head = [blob('head', hx, 0, hz, 0.96, 0.86, 0.88, C['skin'])]
for s in (-1, 1):
    ex, ez = px(80 + s * 16.5, 86)
    head.append(blob(f'eye_{s}', ex, -0.4, ez, 0.075, 0.05, 0.12, C['eye']))
    head.append(blob(f'eye_hi_{s}', ex - 0.012, -0.43, ez + 0.03, 0.022, 0.01, 0.03, C['towel']))
    cx_, cz_ = px(80 + s * 26, 99)
    head.append(blob(f'cheek_{s}', cx_, -0.37, cz_, 0.13, 0.04, 0.08, C['cheek']))
    head.append(blob(f'ear_{s}', s * 0.47, 0.02, hz - 0.08, 0.1, 0.12, 0.17, C['skin']))
mx, mz = px(80, 101)
head.append(torus('mouth', mx, -0.415, mz + 0.035, 0.05, 0.011, C['mouth'], arc=0.45))
# hair: cap over the crown and back, puffs over the ears, a bun at the back, soft bangs
head.append(blob('hair_cap', hx, 0.05, hz + 0.09, 0.99, 0.86, 0.78, C['hair']))
head.append(blob('hair_back', hx, 0.17, hz - 0.06, 0.94, 0.6, 0.72, C['hair']))
for s in (-1, 1):
    head.append(blob(f'hair_side_{s}', s * 0.41, -0.02, hz - 0.1, 0.22, 0.38, 0.4, C['hair']))
for i, (dx, rz) in enumerate(((-0.24, 0.35), (-0.08, 0.1), (0.1, -0.15), (0.26, -0.4))):
    b = blob(f'bang_{i}', dx, -0.3, hz + 0.24 - abs(dx) * 0.25, 0.28, 0.16, 0.22, C['hair'], rot=(0.3, rz, 0))
    head.append(b)
head.append(blob('bun', hx, 0.43, hz + 0.08, 0.36, 0.3, 0.34, C['hair']))
# folded towel on top
tz = px(0, 30)[1]
head.append(rbox('towel_low', -0.33, -0.25, tz - 0.1, 0.33, 0.25, tz + 0.02, C['towel'], r=0.05, wobble=0.006))
head.append(rbox('towel_top', -0.3, -0.22, tz + 0.02, 0.3, 0.22, tz + 0.12, C['towel'], r=0.05, wobble=0.006))
head_pivot = pivot('head_pivot', (0, 0, px(0, 118)[1]), root)
bpy.context.view_layer.update()
adopt(head_pivot, *head)

# ---------------------------------------------------------------- body (samue)
_, z_sh = px(0, 118)
_, z_hem = px(0, 178)
torso = rbox('torso', -0.3, -0.21, z_hem + 0.08, 0.3, 0.21, z_sh, C['robe'], r=0.17)
skirt = rbox('jacket_hem', -0.33, -0.23, z_hem, 0.33, 0.23, z_hem + 0.22, C['robe'], r=0.12)
neck = cyl('neck', 0, 0, z_sh - 0.05, z_sh + 0.1, 0.1, C['skin'])
for s in (-1, 1):  # crossed collar
    c = rbox(f'collar_{s}', -0.035, -0.225, z_sh - 0.3, 0.035, -0.19, z_sh - 0.1, C['robe_dark'], r=0.017)
    c.location.x = s * 0.07
    c.rotation_euler = (0, s * 0.5, 0)
_, z_obi = px(0, 152)
rbox('obi', -0.32, -0.225, z_obi - 0.06, 0.32, 0.225, z_obi + 0.06, C['obi'], r=0.05)
blob('bow_knot', 0, -0.25, z_obi, 0.1, 0.06, 0.1, C['obi'])
for s in (-1, 1):
    blob(f'bow_loop_{s}', s * 0.1, -0.25, z_obi + 0.015, 0.17, 0.06, 0.12, C['obi'], rot=(0, s * 0.3, 0))
    blob(f'bow_tail_{s}', s * 0.05, -0.245, z_obi - 0.09, 0.06, 0.04, 0.14, C['obi'], rot=(0, -s * 0.35, 0))

# ---------------------------------------------------------------- arms (pivot at the shoulder)
arm_pivots = {}
for side, s in (('right', 1), ('left', -1)):   # image-right / image-left in the front view
    sx, sz = px(80 + s * 27, 125)
    pv = pivot(f'arm_{side}', (sx, 0, sz), root)
    bpy.context.view_layer.update()
    sleeve = blob(f'sleeve_{side}', sx + s * 0.05, 0, sz - 0.13, 0.17, 0.2, 0.3, C['robe'], rot=(0, s * 0.18, 0))
    hx_, hz_ = px(80 + s * 36, 163)
    hand = blob(f'hand_{side}', hx_, -0.02, hz_, 0.13, 0.13, 0.13, C['skin'])
    forearm = cyl(f'forearm_{side}', (sx + hx_) / 2 + s * 0.03, -0.01, hz_ + 0.03, sz - 0.2, 0.045, C['skin'],
                  rot=(0, s * 0.15, 0))
    adopt(pv, sleeve, forearm, hand)
    arm_pivots[side] = pv

# ---------------------------------------------------------------- legs (pivot at the hip)
leg_pivots = {}
for side, s in (('right', 1), ('left', -1)):
    lx = s * 0.13
    _, hip_z = px(0, 172)
    pv = pivot(f'leg_{side}', (lx, 0, hip_z), root)
    bpy.context.view_layer.update()
    shorts = blob(f'shorts_{side}', lx, 0, hip_z - 0.05, 0.25, 0.27, 0.24, C['robe'])
    shin = cyl(f'shin_{side}', lx, 0, 0.07, hip_z - 0.08, 0.065, C['skin'])
    sandal = blob(f'sandal_{side}', lx, -0.05, 0.035, 0.19, 0.32, 0.08, C['sandal'])
    toe = blob(f'foot_{side}', lx, -0.06, 0.08, 0.13, 0.22, 0.08, C['skin'])
    adopt(pv, shorts, shin, sandal, toe)
    leg_pivots[side] = pv

# parent loose body parts to root
for o in list(scene.objects):
    if o.parent is None and o is not root and o.type in ('MESH', 'FONT'):
        o.parent = root

# ---------------------------------------------------------------- light + camera
clay.sun('key', (math.radians(48), math.radians(-20), math.radians(-35)), 3.6, angle=10)
clay.area_light('fill', (0, -4, 2.5), (math.radians(70), 0, 0), 4, 120, color=(1, 0.88, 0.76))
clay.area_light('rim', (1.5, 3, 3), (math.radians(-50), math.radians(20), 0), 3, 80, color=(1, 0.82, 0.62))
TILT = math.radians(7)
cd = bpy.data.cameras.new('cam')
cd.type = 'ORTHO'
cd.ortho_scale = CELL_H / 100
cam = bpy.data.objects.new('cam', cd)
scene.collection.objects.link(cam)
scene.camera = cam
cam.rotation_euler = (math.pi / 2 - TILT, 0, 0)
cam.location = (0, -10, (SOLE - CELL_H / 2) / 100 + 10 * math.tan(TILT))


def align_soles():
    """Nudge the camera so the soles land exactly on y=SOLE (tilt shifts them slightly)."""
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update()
    sole = world_to_camera_view(scene, cam, Vector((0, -0.05, 0)))
    want = 1 - SOLE / CELL_H
    up = cam.matrix_world.to_quaternion() @ Vector((0, 1, 0))
    cam.location -= up * (want - sole.y) * cd.ortho_scale


align_soles()
align_soles()

# ---------------------------------------------------------------- poses + atlas
FACINGS = [0, math.pi / 2, math.pi]          # front, side (faces image-right), back
POSES = [(0, 0), (1, 0.42), (-1, 0.42)]       # (stride sign, swing angle)


def set_pose(stride, swing):
    leg_pivots['right'].rotation_euler = (-stride * swing, 0, 0)
    leg_pivots['left'].rotation_euler = (stride * swing, 0, 0)
    arm_pivots['right'].rotation_euler = (stride * swing * 0.8, 0, 0)
    arm_pivots['left'].rotation_euler = (-stride * swing * 0.8, 0, 0)
    root.location.z = 0.02 * abs(stride)       # tiny bounce; the game adds its own lift


DEMO = clay.DEMO
tmp = os.path.join(DEMO, 'out', 'hero')
os.makedirs(tmp, exist_ok=True)
import numpy as np  # noqa: E402

atlas = np.zeros((CELL_H * 3, CELL_W * 3, 4), dtype=np.float32)
for row, (stride, swing) in enumerate(POSES):
    for col, rz in enumerate(FACINGS):
        root.rotation_euler = (0, 0, rz)
        set_pose(stride, swing)
        path = os.path.join(tmp, f'r{row}c{col}.png')
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(path)
        a = np.empty(CELL_W * CELL_H * 4, dtype=np.float32)
        img.pixels.foreach_get(a)
        a = a.reshape(CELL_H, CELL_W, 4)[::-1]      # blender rows are bottom-up
        atlas[row * CELL_H:(row + 1) * CELL_H, col * CELL_W:(col + 1) * CELL_W] = a
        bpy.data.images.remove(img)

out = bpy.data.images.new('atlas', CELL_W * 3, CELL_H * 3, alpha=True)
out.pixels.foreach_set(atlas[::-1].ravel())
for fmt, ext in (('PNG', 'png'), ('WEBP', 'webp')):
    scene.render.image_settings.file_format = fmt
    scene.render.image_settings.color_mode = 'RGBA'
    if fmt == 'WEBP':
        scene.render.image_settings.quality = 92
    dst = os.path.join(DEMO, 'out', 'hero-atlas.png') if fmt == 'PNG' else \
        os.path.join(DEMO, 'game', 'public', 'art', 'visitor.webp')
    out.save_render(dst, scene=scene)
print('DONE hero atlas')
