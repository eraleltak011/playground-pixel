"""Shared clay-diorama toolkit for Blender (run inside Blender's Python).

Grid convention (matches the game's map JSON):
  cell (col, row): col 0..COLS left->right, row 0..ROWS back->front.
  world x = col, world y = ROWS - row, z = up. One cell = 1 Blender unit.
"""
import math
import random

import bmesh
import bpy
from mathutils import Vector

RNG = random.Random(7)


# ---------------------------------------------------------------- scene setup
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()  # materials died with the old file
    _grain.clear()
    global _font
    _font = None
    scene = bpy.context.scene
    try:
        scene.render.engine = 'BLENDER_EEVEE'
    except TypeError:
        scene.render.engine = 'BLENDER_EEVEE_NEXT'
    return scene


def setup_render(scene, width=1440, height=811, samples=64):
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = width, height, 100
    r.film_transparent = True
    r.image_settings.file_format = 'PNG'
    r.image_settings.color_mode = 'RGBA'
    ee = scene.eevee
    for attr, val in (('taa_render_samples', samples), ('use_raytracing', True),
                      ('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 8),
                      ('use_gtao', True), ('fast_gi_distance', 2.0)):
        if hasattr(ee, attr):
            try:
                setattr(ee, attr, val)
            except Exception:
                pass
    try:
        o = ee.ray_tracing_options
        o.resolution_scale = '1'
        o.trace_max_roughness = 0.6
        o.screen_trace_quality = 0.8
    except Exception:
        pass
    vs = scene.view_settings
    # Standard keeps lantern light amber; AgX pushed bright warm colours toward white.
    vs.view_transform = 'Standard'
    vs.exposure = -0.35
    vs.gamma = 1.0
    world = bpy.data.worlds.new('World')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (1.0, 0.72, 0.52, 1)
    bg.inputs['Strength'].default_value = 0.35
    scene.world = world


# ---------------------------------------------------------------- materials
_mats = {}


def clay(name, rgb, rough=0.92, bump=0.35, scale=6.0, sss=0.08, emit=None, emit_strength=0.0,
         metallic=0.0, coat=0.0, coat_rough=0.12, sheen=0.0, spec=0.25):
    """Matte clay: noise bump + subtle per-object colour wobble + a little SSS."""
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    p = n['Principled BSDF']
    p.inputs['Roughness'].default_value = rough
    if 'Subsurface Weight' in p.inputs:
        p.inputs['Subsurface Weight'].default_value = sss
        p.inputs['Subsurface Radius'].default_value = (0.3, 0.15, 0.1)
    p.inputs['Specular IOR Level'].default_value = spec
    p.inputs['Metallic'].default_value = metallic
    p.inputs['Coat Weight'].default_value = coat          # varnish / glaze: sharp reflections
    p.inputs['Coat Roughness'].default_value = coat_rough
    p.inputs['Sheen Weight'].default_value = sheen        # cloth: soft bright rim
    p.inputs['Sheen Roughness'].default_value = 0.4

    tc = n.new('ShaderNodeTexCoord')
    info = n.new('ShaderNodeObjectInfo')
    noise = n.new('ShaderNodeTexNoise')
    noise.noise_dimensions = '4D'
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 6.0
    noise.inputs['Roughness'].default_value = 0.6
    l.new(tc.outputs['Object'], noise.inputs['Vector'])
    l.new(info.outputs['Random'], noise.inputs['W'])

    fine = n.new('ShaderNodeTexNoise')
    fine.noise_dimensions = '4D'
    fine.inputs['Scale'].default_value = scale * 6
    fine.inputs['Detail'].default_value = 3.0
    l.new(tc.outputs['Object'], fine.inputs['Vector'])
    l.new(info.outputs['Random'], fine.inputs['W'])

    mixh = n.new('ShaderNodeMath')
    mixh.operation = 'MULTIPLY_ADD'
    mixh.inputs[1].default_value = 0.35
    l.new(fine.outputs['Fac'], mixh.inputs[0])
    l.new(noise.outputs['Fac'], mixh.inputs[2])

    bmp = n.new('ShaderNodeBump')
    bmp.inputs['Strength'].default_value = min(1.0, bump * 1.8)
    bmp.inputs['Distance'].default_value = 0.05
    l.new(mixh.outputs[0], bmp.inputs['Height'])
    l.new(bmp.outputs['Normal'], p.inputs['Normal'])

    # colour wobble: base * (0.9 .. 1.08) by object random + low-freq noise
    ramp = n.new('ShaderNodeMapRange')
    ramp.inputs['To Min'].default_value = 0.88
    ramp.inputs['To Max'].default_value = 1.08
    l.new(noise.outputs['Fac'], ramp.inputs['Value'])
    rgbn = n.new('ShaderNodeRGB')
    rgbn.outputs[0].default_value = (*rgb, 1)
    mul = n.new('ShaderNodeVectorMath')
    mul.operation = 'SCALE'
    l.new(rgbn.outputs[0], mul.inputs[0])
    l.new(ramp.outputs[0], mul.inputs['Scale'])
    l.new(mul.outputs[0], p.inputs['Base Color'])

    if emit:
        p.inputs['Emission Color'].default_value = (*emit, 1)
        p.inputs['Emission Strength'].default_value = emit_strength
    _mats[name] = m
    return m


_grain = {}   # material name -> {'x': mat, 'y': mat, 'z': mat}


def wood(name, light_hex, dark_hex, rough=(0.22, 0.42), coat=0.45, scale=1.0, bump=0.3):
    """Varnished wood: streaky grain along the piece's long axis, glossy coat on top.
    Returns the x-grain material; rbox() swaps in the y/z variant for pieces that run that way."""
    if name in _mats:
        return _mats[name]
    variants = {}
    for axis, sc in (('x', (0.35, 14, 14)), ('y', (14, 0.35, 14)), ('z', (14, 14, 0.35))):
        m = bpy.data.materials.new(f'{name}_{axis}')
        m.use_nodes = True
        n, l = m.node_tree.nodes, m.node_tree.links
        p = n['Principled BSDF']
        tc, info = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeObjectInfo')
        off = n.new('ShaderNodeVectorMath'); off.operation = 'MULTIPLY_ADD'
        off.inputs[1].default_value = (1, 1, 1)
        rnd = n.new('ShaderNodeCombineXYZ')
        for i in range(3):
            l.new(info.outputs['Random'], rnd.inputs[i])
        mul = n.new('ShaderNodeVectorMath'); mul.operation = 'SCALE'; mul.inputs['Scale'].default_value = 37.0
        l.new(rnd.outputs[0], mul.inputs[0])
        l.new(tc.outputs['Object'], off.inputs[0]); l.new(mul.outputs[0], off.inputs[2])
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = tuple(v * scale for v in sc)
        l.new(off.outputs[0], mp.inputs['Vector'])
        grain = n.new('ShaderNodeTexNoise')
        grain.inputs['Scale'].default_value = 1.0; grain.inputs['Detail'].default_value = 8.0
        grain.inputs['Roughness'].default_value = 0.62; grain.inputs['Distortion'].default_value = 0.6
        l.new(mp.outputs[0], grain.inputs['Vector'])
        ramp = n.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.35, 0.68
        ramp.color_ramp.elements[0].color = (*hexrgb(dark_hex), 1)
        ramp.color_ramp.elements[1].color = (*hexrgb(light_hex), 1)
        l.new(grain.outputs['Fac'], ramp.inputs['Fac']); l.new(ramp.outputs['Color'], p.inputs['Base Color'])
        rr = n.new('ShaderNodeMapRange')
        rr.inputs['To Min'].default_value, rr.inputs['To Max'].default_value = rough[1], rough[0]
        l.new(grain.outputs['Fac'], rr.inputs['Value']); l.new(rr.outputs[0], p.inputs['Roughness'])
        # clay softness stays: big low-frequency dents under the varnish
        dent = n.new('ShaderNodeTexNoise'); dent.inputs['Scale'].default_value = 3.0
        l.new(tc.outputs['Object'], dent.inputs['Vector'])
        mixh = n.new('ShaderNodeMath'); mixh.operation = 'MULTIPLY_ADD'; mixh.inputs[1].default_value = 0.4
        l.new(grain.outputs['Fac'], mixh.inputs[0]); l.new(dent.outputs['Fac'], mixh.inputs[2])
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = 0.03
        l.new(mixh.outputs[0], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
        l.new(b.outputs['Normal'], p.inputs['Coat Normal'])
        p.inputs['Coat Weight'].default_value = coat
        p.inputs['Coat Roughness'].default_value = 0.1
        p.inputs['Specular IOR Level'].default_value = 0.4
        variants[axis] = m
    _grain[variants['x'].name] = variants
    _mats[name] = variants['x']
    return variants['x']


def hexrgb(h):
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


# ---------------------------------------------------------------- geometry
def _link(obj, mat, collection=None):
    (collection or bpy.context.scene.collection).objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    return obj


def rbox(name, x0, y0, z0, x1, y1, z1, mat, r=0.05, seg=3, wobble=0.0):
    """Rounded box from world-space min/max corners (clay-soft edges)."""
    sx, sy, sz = x1 - x0, y1 - y0, z1 - z0
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    r = min(r, sx / 2.05, sy / 2.05, sz / 2.05)
    if r > 0.001:
        res = bmesh.ops.bevel(bm, geom=list(bm.edges), offset=r, segments=seg, profile=0.5,
                              affect='EDGES', clamp_overlap=True)
        for f in res['faces']:
            f.smooth = True
    if wobble:
        for v in bm.verts:
            v.co += Vector((RNG.uniform(-1, 1), RNG.uniform(-1, 1), RNG.uniform(-1, 1))) * wobble
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    if mat is not None and mat.name in _grain:   # wood grain follows the long side
        mat = _grain[mat.name]['xyz'[max(range(3), key=lambda i: (sx, sy, sz)[i])]]
    return _link(ob, mat)


def blob(name, x, y, z, sx, sy, sz, mat, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=0.5)
    for f in bm.faces:
        f.smooth = True
    for v in bm.verts:
        v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = (x, y, z)
    ob.rotation_euler = rot
    return _link(ob, mat)


def cyl(name, x, y, z0, z1, radius, mat, verts=32, rot=None, r_top=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=radius,
                          radius2=radius if r_top is None else r_top, depth=z1 - z0)
    for f in bm.faces:
        f.smooth = len(f.verts) == 4
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = (x, y, (z0 + z1) / 2)
    if rot:
        ob.rotation_euler = rot
    return _link(ob, mat)


def torus(name, x, y, z, major, minor, mat, rot=(math.pi / 2, 0, 0), arc=1.0):
    bm = bmesh.new()
    segs, rings = 48, 12
    closed = arc >= 1
    n = segs if closed else max(2, int(segs * arc))
    span = math.pi * 2 * min(arc, 1)
    start = -math.pi / 2 - span / 2  # open arcs hang downward (a bowl shape)
    verts = []
    for i in range(n if closed else n + 1):
        a = start + span * i / n
        ring = []
        for j in range(rings):
            b = math.pi * 2 * j / rings
            rr = major + minor * math.cos(b)
            ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), minor * math.sin(b))))
        verts.append(ring)
    for i in range(n):
        a_ring, b_ring = verts[i], verts[(i + 1) % len(verts)]
        for j in range(rings):
            f = bm.faces.new((a_ring[j], b_ring[j], b_ring[(j + 1) % rings], a_ring[(j + 1) % rings]))
            f.smooth = True
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    ob.location = (x, y, z)
    ob.rotation_euler = rot
    return _link(ob, mat)


# ---------------------------------------------------------------- lights/camera
def area_light(name, loc, rot, size, energy, color=(1, 0.85, 0.7)):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.size, ld.energy, ld.color = size, energy, color
    ob = bpy.data.objects.new(name, ld)
    ob.location, ob.rotation_euler = loc, rot
    bpy.context.scene.collection.objects.link(ob)
    return ob


def point_light(name, loc, energy, color=(1, 0.7, 0.4), radius=0.2):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy, ld.color, ld.shadow_soft_size = energy, color, radius
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    bpy.context.scene.collection.objects.link(ob)
    return ob


def sun(name, rot, energy, color=(1, 0.9, 0.78), angle=12):
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy, ld.color, ld.angle = energy, color, math.radians(angle)
    ob = bpy.data.objects.new(name, ld)
    ob.rotation_euler = rot
    bpy.context.scene.collection.objects.link(ob)
    return ob


def camera_look(scene, loc, target, lens=40):
    cd = bpy.data.cameras.new('Camera')
    cd.lens = lens
    cd.sensor_fit = 'HORIZONTAL'
    ob = bpy.data.objects.new('Camera', cd)
    ob.location = loc
    direction = Vector(target) - Vector(loc)
    ob.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(ob)
    scene.camera = ob
    return ob


def to_screen(scene, cam, point):
    """World point -> normalized image coords (0..1, y down) like the map JSON."""
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update()
    co = world_to_camera_view(scene, cam, Vector(point))
    return [round(co.x, 4), round(1 - co.y, 4)]


# ---------------------------------------------------------------- output
def _box_blur(a, r):
    """Separable box blur (edge-clamped) on an HxWxC array, radius r px."""
    import numpy as np
    for axis in (0, 1):
        pad = [(0, 0)] * a.ndim
        pad[axis] = (r + 1, r)
        p = np.pad(a, pad, mode='edge')
        c = np.cumsum(p, axis=axis)
        n = a.shape[axis]
        hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
        lo = np.take(c, np.arange(0, n), axis=axis)
        a = (hi - lo) / (2 * r + 1)
    return a


def _gauss(a, r):
    for _ in range(3):  # three box passes ~ gaussian
        a = _box_blur(a, max(1, r // 2))
    return a


def light_pass(rgb, alpha, bloom=0.55, threshold=0.72, warmth=0.06, vignette=0.22):
    """The 'light' half of the hybrid look, applied to the clay render:
    lantern/paper glow bleeds (bloom), a warm evening grade, and a soft vignette."""
    import numpy as np
    luma = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    bright = rgb * np.clip((luma - threshold) / (1 - threshold), 0, 1)[..., None] * alpha
    glow = np.zeros_like(rgb)
    for r, wgt in ((4, 0.5), (14, 0.35), (40, 0.25)):
        glow += _gauss(bright, r) * wgt
    glow *= np.array([1.0, 0.78, 0.5], dtype=np.float32)        # glow is warm, never white
    out = rgb + glow * bloom
    out = out * np.array([1 + warmth, 1.0, 1 - warmth * 1.4], dtype=np.float32)  # warm grade
    h, w = luma.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    out *= (1 - vignette * np.clip(d - 0.55, 0, 1) ** 1.5)[..., None]
    return np.clip(out, 0, 1)


def flat_array(png_path, bg_hex, light=True):
    """Transparent render -> flat RGB float array (Blender row order: bottom-up) with the light pass."""
    import numpy as np
    img = bpy.data.images.load(png_path)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    px = px.reshape(h, w, 4)
    bg = np.array([int(bg_hex.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)], dtype=np.float32)
    a = px[..., 3:4]
    rgb = px[..., :3] * a + bg * (1 - a)  # image is sRGB-encoded display values
    return light_pass(rgb, a) if light else rgb


def save_rgb(rgb, out_path, fmt='WEBP', quality=90):
    import numpy as np
    h, w = rgb.shape[:2]
    px = np.ones((h, w, 4), dtype=np.float32)
    px[..., :3] = rgb
    out = bpy.data.images.new('flat', w, h, alpha=False)
    out.pixels.foreach_set(np.ascontiguousarray(px).ravel())
    scene = bpy.context.scene
    scene.render.image_settings.file_format = fmt
    scene.render.image_settings.color_mode = 'RGB'
    if fmt == 'WEBP':
        scene.render.image_settings.quality = quality
    out.save_render(out_path, scene=scene)
    bpy.data.images.remove(out)


def crop_px(rgb, rect):
    """Cut rect [x, y, w, h] (top-left origin, pixels) out of a bottom-up array."""
    x, y, w, h = rect
    H = rgb.shape[0]
    return rgb[H - (y + h):H - y, x:x + w]


def flatten_to(png_path, out_path, bg_hex, fmt='WEBP', quality=90, light=True):
    """Composite the transparent render over a flat backdrop colour, add the light pass, save."""
    save_rgb(flat_array(png_path, bg_hex, light), out_path, fmt, quality)


# ================================================================ room kit
# Pieces shared by every bathhouse room so they all read as one set.
import glob
import json
import os
import unicodedata

DEMO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
_font = None


def font():
    global _font
    if _font is None:
        paths = [f for f in glob.glob('/System/Library/Fonts/*.ttc') if '丸ゴ' in unicodedata.normalize('NFC', f)]
        _font = bpy.data.fonts.load(paths[0]) if paths else None
    return _font


def text(name, body, x, y, z, size, mat, depth=0.03, facing='-y'):
    """Extruded clay lettering standing upright, readable from the front (-y)."""
    cu = bpy.data.curves.new(name, 'FONT')
    cu.body = body
    if font():
        cu.font = font()
    cu.size = size
    cu.extrude = depth
    cu.bevel_depth = depth * 0.5
    cu.bevel_resolution = 2
    cu.align_x, cu.align_y = 'CENTER', 'CENTER'
    ob = bpy.data.objects.new(name, cu)
    ob.location = (x, y, z)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    return _link(ob, mat)


def noren(prefix, x0, x1, y, top, length, cloth, rod_mat, tab_mat, label=None, label_mat=None,
          panels=None, emblem=None):
    """Rod + split cloth panels hanging in front of a doorway (faces -y)."""
    width = x1 - x0
    panels = panels or max(2, round(width / 0.95))
    cx = (x0 + x1) / 2
    rod = cyl(f'{prefix}_rod', cx, y + 0.06, -(width / 2 + 0.2), width / 2 + 0.2, 0.065, rod_mat,
              rot=(0, math.pi / 2, 0))
    rod.location.z = top + 0.05
    pw = (width - 0.1) / panels
    for i in range(panels):
        px = x0 + 0.05 + i * pw
        p = rbox(f'{prefix}_cloth_{i}', px + 0.02, y - 0.03, top - length, px + pw - 0.02, y + 0.03, top,
                 cloth, r=0.03)
        p.rotation_euler = ((i - (panels - 1) / 2) * 0.02, 0, 0)
        rbox(f'{prefix}_tab_{i}', px + pw / 2 - 0.12, y - 0.06, top - 0.06, px + pw / 2 + 0.12, y + 0.1, top + 0.2,
             tab_mat, r=0.03)
    lz = top - length * 0.5
    if label:
        text(f'{prefix}_label', label, cx, y - 0.06, lz, min(0.62, width / max(1, len(label)) * 0.62), label_mat)
    if emblem == 'onsen':
        torus(f'{prefix}_bowl', cx, y - 0.06, lz - 0.05, 0.3, 0.04, label_mat, arc=0.5)
        for i, dx in enumerate((-0.14, 0, 0.14)):
            s = rbox(f'{prefix}_steam_{i}', cx + dx - 0.03, y - 0.07, lz - 0.08, cx + dx + 0.03, y - 0.04, lz + 0.24,
                     label_mat, r=0.025)
            s.rotation_euler = (0, 0.16 if i != 1 else -0.12, 0)


def lantern(prefix, x, y, z, body_mat, glow_mat, energy=120):
    rbox(f'{prefix}', x - 0.25, y - 0.3, z - 0.32, x + 0.25, y, z + 0.32, body_mat, r=0.05)
    rbox(f'{prefix}_glow', x - 0.19, y - 0.32, z - 0.25, x + 0.19, y - 0.03, z + 0.25, glow_mat, r=0.04)
    point_light(f'{prefix}_light', (x, y - 0.55, z), energy, color=(1, 0.66, 0.34), radius=0.45)


def kawara_back(prefix, x0, x1, y, z, mat):
    n = int((x1 - x0) / 0.48) + 1
    for row, (dy, dz) in enumerate(((0.55, 0.0), (0.0, 0.2))):
        for i in range(n):
            blob(f'{prefix}_{row}_{i}', x0 + i * 0.48 + row * 0.24, y + dy, z + dz, 0.6, 0.85, 0.36, mat,
                 rot=(0.25, 0, 0))


def kawara_side(prefix, x, y0, y1, z, mat, tilt):
    n = int((y1 - y0) / 0.48) + 1
    for i in range(n):
        blob(f'{prefix}_{i}', x, y1 - i * 0.48, z, 0.85, 0.6, 0.36, mat, rot=(0, tilt, 0))


def front_rail(prefix, x0, x1, height, plaster, wood, stone, moss=None, y=0.0):
    """Low wall + stones along the front edge; y shifts it (negative = in front of the floor)."""
    rbox(f'{prefix}_wall', x0, y + 0.05, 0, x1, y + 0.4, height, plaster, r=0.05)
    rbox(f'{prefix}_cap', x0 - 0.05, y, height, x1 + 0.05, y + 0.45, height + 0.14, wood, r=0.06)
    n_posts = max(2, round((x1 - x0) / 2.2) + 1)
    for i in range(n_posts):
        x = x0 + 0.15 + i * (x1 - x0 - 0.3) / (n_posts - 1)
        rbox(f'{prefix}_post_{i}', x - 0.14, y - 0.02, 0, x + 0.14, y + 0.38, height, wood, r=0.05)
    n = max(1, int((x1 - x0) / 0.62))
    for i in range(n):
        x = x0 + 0.31 + i * (x1 - x0) / n
        blob(f'{prefix}_stone_{i}', x, y - 0.15, 0.14, 0.62, 0.4, 0.34, stone, rot=(0, 0, RNG.uniform(-0.1, 0.1)))
        if moss and i % 2 == 0:
            blob(f'{prefix}_moss_{i}', x + 0.05, y - 0.12, 0.3, 0.42, 0.3, 0.12, moss)


# ---------------------------------------------------------------- map output
def cells_of(rows, cols, x0, y0, x1, y1, eps=0.05):
    c0, c1 = math.floor(x0 + eps), math.ceil(x1 - eps)
    r0, r1 = rows - math.ceil(y1 - eps), rows - math.floor(y0 + eps)
    c0, r0 = max(c0, 0), max(r0, 0)
    return [c0, r0, min(c1, cols) - c0, min(r1, rows) - r0]


def screen_box(scene, cam, pts):
    s = [to_screen(scene, cam, p) for p in pts]
    xs, ys = [p[0] for p in s], [p[1] for p in s]
    return [round(min(xs), 3), round(min(ys), 3), round(max(xs), 3), round(max(ys), 3)]


def cutaway_rows(scene, cam, rows, x_mid, top_point, shin=0.35, rd=1.0):
    """Rows where even the hero's shins would be hidden behind a low front wall."""
    top = to_screen(scene, cam, top_point)[1]
    return [r for r in range(rows) if to_screen(scene, cam, (x_mid, (rows - r - 0.5) * rd, shin))[1] > top]


def write_outputs(room, art_name, scene, data, meta, bg_hex, preview):
    """Render, then write art + map into game/ and meta (openings/anchors) into out/meta/."""
    out = os.path.join(DEMO, 'out')
    os.makedirs(os.path.join(out, 'meta'), exist_ok=True)
    with open(os.path.join(out, 'meta', f'{room}.json'), 'w') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    raw = os.path.join(out, f'{room}-preview.png' if preview else f'{room}.png')
    scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)
    if not preview:
        flatten_to(raw, os.path.join(DEMO, 'game', 'public', 'art', f'{art_name}.webp'), bg_hex)
        with open(os.path.join(DEMO, 'game', 'public', 'maps', f'{room}.json'), 'w') as f:
            json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print('DONE', raw)


def source_map(room):
    """The original painted map (titles, spots, projection) the Blender room is fitted to."""
    with open(os.path.join(DEMO, 'blender', 'source-maps', f'{room}.json')) as f:
        return json.load(f)


def palette():
    """The bathhouse palette. Every room uses these so they read as one building.
    Clay shapes everywhere, but each material answers light its own way."""
    P = {
        'tile_a': ('#f0cf9c', dict(rough=0.4, coat=0.5, bump=0.25)),
        'tile_b': ('#d98a48', dict(rough=0.4, coat=0.5, bump=0.25)),
        'grout': ('#b9875a', dict(bump=0.1)),
        'plaster': ('#ecc893', dict(rough=0.95, bump=0.5, scale=3.5, spec=0.15)),
        'roof': ('#86838a', dict(rough=0.5, coat=0.3, coat_rough=0.3, bump=0.5, scale=5)),
        'stone': ('#8b7a74', dict(rough=0.55, bump=0.6, scale=4, spec=0.4)),
        'indigo': ('#3d4785', dict(bump=0.3, scale=14, sss=0.02, sheen=0.9)),
        'vermilion': ('#b8463a', dict(bump=0.3, scale=14, sss=0.02, sheen=0.9)),
        'charcoal': ('#4a5560', dict(bump=0.3, scale=14, sss=0.02, sheen=0.9)),
        'moss_cloth': ('#4f8a74', dict(bump=0.3, scale=14, sss=0.02, sheen=0.9)),
        'white': ('#f4efe6', dict(rough=0.3, coat=0.6, bump=0.15)),
        'brass': ('#d4a43c', dict(rough=0.28, metallic=1.0, bump=0.1)),
        'paper': ('#f6e6c6', dict(bump=0.1, sss=0.4)),
        'green': ('#7a9a3c', dict(rough=0.45, coat=0.3, bump=0.3)), 'moss': ('#7f9a3e', dict(bump=0.7, scale=12)),
        'pink': ('#f29bb0', dict(bump=0.2, sss=0.3)), 'blossom_white': ('#f6f0e2', dict(bump=0.2, sss=0.3)),
        'maple': ('#d9502e', dict(bump=0.3, sss=0.2)), 'maple_b': ('#e88a32', dict(bump=0.3, sss=0.2)),
        'celadon': ('#9fc0a6', dict(rough=0.2, coat=0.8, bump=0.15)),
        'water': ('#7fc4c0', dict(rough=0.05, coat=1.0, bump=0.05, sss=0.0)),
        'tatami': ('#cdbf7a', dict(rough=0.75, sheen=0.3, bump=0.6, scale=20)),
        'tatami_edge': ('#5d7c4a', dict(bump=0.2, sheen=0.6)),
        'rattan': ('#d1a35f', dict(rough=0.6, coat=0.2, bump=0.8, scale=25)),
        'card_a': ('#f1e3c4', dict(bump=0.1)), 'card_b': ('#e5b9a0', dict(bump=0.1)),
    }
    M = {k: clay(k, hexrgb(h), **kw) for k, (h, kw) in P.items()}
    # varnished wood (grain direction picked per piece)
    M['wood'] = wood('wood', '#b8653a', '#8a4526')
    M['wood_dark'] = wood('wood_dark', '#8a4a2c', '#5e2f1c')
    M['wood_light'] = wood('wood_light', '#d69560', '#b06a3a')
    M['plank'] = wood('plank', '#d08549', '#a85e30', rough=(0.16, 0.34), coat=0.6)
    M['plank_b'] = wood('plank_b', '#c47a40', '#9c5428', rough=(0.16, 0.34), coat=0.6)
    # amber paper glow: saturated, not white
    M['lamp'] = clay('lamp_glow', hexrgb('#ffc477'), emit=hexrgb('#ff9b3d'), emit_strength=3.2, sss=0.5)
    M['paper_glow'] = clay('paper_glow', hexrgb('#f6d49a'), emit=hexrgb('#ffa94d'), emit_strength=1.3, sss=0.5)
    M['garden_glow'] = clay('garden_glow', hexrgb('#ffe1a8'), emit=hexrgb('#ffc56e'), emit_strength=2.0)
    return M


def fit_camera(scene, cam, corners, target, params=None, iters=400):
    """Solve camera placement so the floor corners land on `target` (normalized, y down).

    corners/target: 4 floor points [back-left, back-right, front-right, front-left].
    Varies camera x/y/z, look-at x/z and lens by coordinate descent. Matching the
    painted projection keeps every spot, portal and NPC tile of the original map valid.
    """
    from bpy_extras.object_utils import world_to_camera_view
    p = dict(params or {})
    keys = ['cx', 'cy', 'cz', 'tx', 'tz', 'lens']
    step = {'cx': 1.0, 'cy': 2.0, 'cz': 1.0, 'tx': 1.0, 'tz': 0.5, 'lens': 4.0}
    ty = p.pop('ty')

    def apply(q):
        cam.location = (q['cx'], q['cy'], q['cz'])
        d = Vector((q['tx'], ty, q['tz'])) - cam.location
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        cam.data.lens = max(10, q['lens'])
        bpy.context.view_layer.update()

    def err(q):
        apply(q)
        e = 0.0
        for c, t in zip(corners, target):
            s = world_to_camera_view(scene, cam, Vector(c))
            if s.z <= 0:
                return 1e9
            e += (s.x - t[0]) ** 2 + ((1 - s.y) - t[1]) ** 2
        return e

    best = err(p)
    for _ in range(iters):
        improved = False
        for k in keys:
            for sgn in (1, -1):
                q = dict(p)
                q[k] += sgn * step[k]
                e = err(q)
                if e < best:
                    p, best, improved = q, e, True
        if not improved:
            for k in keys:
                step[k] *= 0.5
            if max(step.values()) < 1e-4:
                break
    apply(p)
    return p, best


def camera_level(scene, corners, target, init, iters=600):
    """Architectural camera: level (no pitch) so verticals stay vertical and nothing leans,
    framed down onto the floor with lens shift. Solves distance, height, lens and shift so the
    floor corners land on `target` (normalized, y down). Camera stays centred on init['cx']."""
    from bpy_extras.object_utils import world_to_camera_view
    cd = bpy.data.cameras.new('Camera')
    cd.sensor_fit = 'HORIZONTAL'
    cam = bpy.data.objects.new('Camera', cd)
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.rotation_euler = (math.pi / 2, 0, 0)        # looking straight along +y
    p = dict(cy=init['cy'], cz=init['cz'], lens=init.get('lens', 50.0), shift=init.get('shift', -0.3))
    step = dict(cy=2.0, cz=1.0, lens=4.0, shift=0.05)

    def apply(q):
        cam.location = (init['cx'], q['cy'], q['cz'])
        cd.lens = max(10.0, q['lens'])
        cd.shift_y = q['shift']
        bpy.context.view_layer.update()

    def err(q):
        apply(q)
        e = 0.0
        for c, t in zip(corners, target):
            s = world_to_camera_view(scene, cam, Vector(c))
            if s.z <= 0:
                return 1e9
            e += (s.x - t[0]) ** 2 + ((1 - s.y) - t[1]) ** 2
        return e

    best = err(p)
    for _ in range(iters):
        improved = False
        for k in p:
            for sgn in (1, -1):
                q = dict(p)
                q[k] += sgn * step[k]
                e = err(q)
                if e < best:
                    p, best, improved = q, e, True
        if not improved:
            for k in step:
                step[k] *= 0.5
            if max(step.values()) < 1e-5:
                break
    apply(p)
    print('CAMERA LEVEL', {k: round(v, 3) for k, v in p.items()}, 'err', round(best, 6))
    return cam


def lattice_door(prefix, x0, x1, y, h, wood, glow, panels=2, open_frac=0.0, bars=6):
    """Sliding koshi-do: wooden frame + vertical bars, warm paper glowing behind.
    open_frac slides the right panel left to leave a gap."""
    w = (x1 - x0) / panels
    for i in range(panels):
        px0 = x0 + i * w
        if i == panels - 1 and open_frac:
            px0 -= w * open_frac
        dy = 0.02 if i % 2 else 0.08          # panels run on two tracks
        rbox(f'{prefix}_paper_{i}', px0 + 0.06, y + dy + 0.08, 0.12, px0 + w - 0.06, y + dy + 0.1, h - 0.1, glow, r=0.01)
        for (a, b, c, d) in ((px0, px0 + 0.09, 0, h), (px0 + w - 0.09, px0 + w, 0, h),
                             (px0, px0 + w, 0, 0.14), (px0, px0 + w, h - 0.12, h),
                             (px0, px0 + w, h * 0.55 - 0.04, h * 0.55 + 0.04)):
            rbox(f'{prefix}_frame_{i}_{a:.2f}_{c:.2f}', a, y + dy, c, b, y + dy + 0.07, d, wood, r=0.02)
        for k in range(1, bars):
            bx = px0 + k * w / bars
            rbox(f'{prefix}_bar_{i}_{k}', bx - 0.025, y + dy + 0.01, 0.14, bx + 0.025, y + dy + 0.06, h - 0.12,
                 wood, r=0.012)


def sign(prefix, x, y, z, w, h, body, label, label_mat, size=None, vertical=False):
    """Wooden board with carved clay lettering (faces -y)."""
    rbox(f'{prefix}_board', x - w / 2, y - 0.06, z - h / 2, x + w / 2, y, z + h / 2, body, r=0.04)
    if vertical:
        n = len(label)
        step = h / (n + 0.6)
        for i, ch in enumerate(label):
            text(f'{prefix}_ch{i}', ch, x, y - 0.08, z + h / 2 - step * (i + 0.8), size or step * 0.8, label_mat)
    else:
        text(f'{prefix}_label', label, x, y - 0.08, z, size or min(h * 0.6, w / max(1, len(label)) * 0.9), label_mat)


def glass():
    """Clear sash glass: mostly see-through, but catches reflections."""
    if 'glass' in _mats:
        return _mats['glass']
    m = bpy.data.materials.new('glass')
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (0.85, 0.93, 0.95, 1)
    p.inputs['Roughness'].default_value = 0.04
    p.inputs['Alpha'].default_value = 0.08
    p.inputs['Coat Weight'].default_value = 0.35
    p.inputs['Coat Roughness'].default_value = 0.03
    for attr, val in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
        try:
            setattr(m, attr, val)
        except Exception:
            pass
    _mats['glass'] = m
    return m


def sash(prefix, x0, x1, y, h, frame, open_frac=0.0, kick=0.85):
    """Two-panel glass sliding door with a wooden kick panel; right panel slides left by open_frac."""
    w = (x1 - x0) / 2
    for i in range(2):
        px0 = x0 + i * w - (w * open_frac if i == 1 else 0)
        dy = 0.02 if i % 2 else 0.1
        for (a, b, c, d) in ((px0, px0 + 0.08, 0, h), (px0 + w - 0.08, px0 + w, 0, h),
                             (px0, px0 + w, h - 0.1, h), (px0, px0 + w, kick - 0.05, kick + 0.05),
                             (px0, px0 + w, h * 0.62 - 0.03, h * 0.62 + 0.03)):
            rbox(f'{prefix}_frame_{i}_{a:.2f}_{c:.2f}', a, y + dy, c, b, y + dy + 0.07, d, frame, r=0.02)
        rbox(f'{prefix}_kick_{i}', px0 + 0.05, y + dy + 0.01, 0.0, px0 + w - 0.05, y + dy + 0.06, kick, frame, r=0.02)
        rbox(f'{prefix}_glass_{i}', px0 + 0.06, y + dy + 0.03, kick, px0 + w - 0.06, y + dy + 0.04, h - 0.08,
             glass(), r=0.005)


def render_slide_frames(scene, room, bg_hex, doors, fracs, first=None):
    """Re-render with sliding panels moved and save cropped frames for the game.

    doors: {id: (object name prefixes of the moving panel, slide distance, crop rect [x,y,w,h])}.
    Frame 0 is cut from the already-rendered out/<room>.png.
    Saves game/public/art/doors/<room>-<id>-<k>.webp.
    """
    door_dir = os.path.join(DEMO, 'game', 'public', 'art', 'doors')
    os.makedirs(door_dir, exist_ok=True)
    moving = {did: [o for o in scene.objects if o.name.startswith(tuple(p))] for did, (p, _, _) in doors.items()}
    base = {o.name: o.location.x for objs in moving.values() for o in objs}
    for k, frac in enumerate(fracs):
        raw = first or os.path.join(DEMO, 'out', f'{room}.png')
        if k:
            for did, objs in moving.items():
                for o in objs:
                    o.location.x = base[o.name] - doors[did][1] * frac
            raw = os.path.join(DEMO, 'out', f'{room}-slide-{k}.png')
            scene.render.filepath = raw
            scene.render.image_settings.file_format = 'PNG'
            scene.render.image_settings.color_mode = 'RGBA'
            bpy.ops.render.render(write_still=True)
        rgb = flat_array(raw, bg_hex)
        for did, (_, _, rect) in doors.items():
            save_rgb(crop_px(rgb, rect), os.path.join(door_dir, f'{room}-{did}-{k}.webp'), quality=92)
    for o in (o for objs in moving.values() for o in objs):
        o.location.x = base[o.name]


def px_rect(scene, cam, pts, pad=2, W=1440, H=811):
    b = screen_box(scene, cam, pts)
    x0, y0, x1, y1 = int(b[0] * W) - pad, int(b[1] * H) - pad, int(b[2] * W) + pad, int(b[3] * H) + pad
    return [x0, y0, x1 - x0, y1 - y0]


def px(scene, cam, p, W=1440, H=811):
    s = to_screen(scene, cam, p)
    return [round(s[0] * W), round(s[1] * H)]


def hull(pts):
    """Convex hull of 2D points (monotone chain)."""
    pts = sorted(set(map(tuple, pts)))
    if len(pts) < 3:
        return [list(p) for p in pts]

    def half(seq):
        out = []
        for p in seq:
            while len(out) >= 2 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - \
                    (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out
    lo, hi = half(pts), half(pts[::-1])
    return [list(p) for p in lo[:-1] + hi[:-1]]


def box_outline(scene, cam, x0, y0, z0, x1, y1, z1):
    return hull([[round(v, 4) for v in to_screen(scene, cam, (x, y, z))]
                 for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)])


def rail_occluders(scene, cam, spans, height, y=-0.3):
    """The low front rails are the nearest thing in the room: repaint them over people.
    spans: [(x0, x1)] of each rail piece. `below` 0 = always."""
    return [{'below': 0, 'edge': box_outline(scene, cam, x0 - 0.2, y - 0.25, 0, x1 + 0.2, y + 0.46, height + 0.15)}
            for x0, x1 in spans]


def render_sprites(scene, room, bg_hex, groups, W=1440, H=811):
    """Render objects as standalone sprites, lit and occluded exactly as in the room.

    groups: {id: tuple of object-name prefixes}. Everything else becomes a holdout (still
    casts shadows and hides what is behind it, but leaves no pixels). Saves cropped RGBA
    game/public/art/sprites/<room>-<id>.webp and returns {id: [x, y, w, h]} in plate pixels.
    """
    import numpy as np
    out_dir = os.path.join(DEMO, 'game', 'public', 'art', 'sprites')
    os.makedirs(out_dir, exist_ok=True)
    meshes = [o for o in scene.objects if o.type not in ('LIGHT', 'CAMERA', 'EMPTY')]
    rects = {}
    for gid, prefixes in groups.items():
        for o in meshes:
            o.is_holdout = not o.name.startswith(tuple(prefixes))
        raw = os.path.join(DEMO, 'out', f'{room}-sprite-{gid}.png')
        scene.render.filepath = raw
        scene.render.image_settings.file_format = 'PNG'
        scene.render.image_settings.color_mode = 'RGBA'
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(raw)
        w, h = img.size
        px = np.empty(w * h * 4, dtype=np.float32)
        img.pixels.foreach_get(px)
        bpy.data.images.remove(img)
        px = px.reshape(h, w, 4)
        a = px[..., 3:4]
        rgb = light_pass(px[..., :3], a, bloom=0.0)
        ys, xs = np.nonzero(a[..., 0] > 0.02)
        if not len(xs):
            continue
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1   # bottom-up rows
        crop = np.concatenate([rgb, a], axis=2)[y0:y1, x0:x1]
        ch, cw = crop.shape[:2]
        im = bpy.data.images.new('sprite', cw, ch, alpha=True)
        im.pixels.foreach_set(np.ascontiguousarray(crop).ravel())
        scene.render.image_settings.file_format = 'WEBP'
        scene.render.image_settings.color_mode = 'RGBA'
        scene.render.image_settings.quality = 92
        im.save_render(os.path.join(out_dir, f'{room}-{gid}.webp'), scene=scene)
        bpy.data.images.remove(im)
        sx, sy = W / w, H / h
        rects[gid] = [round(x0 * sx), round((h - y1) * sy), round(cw * sx), round(ch * sy)]
    for o in meshes:
        o.is_holdout = False
    return rects
