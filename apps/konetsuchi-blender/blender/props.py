"""Clay props modelled from reference/…/04-modeling-sheets/props-sheet.jpg and 02-sprites.

Each function builds one prop standing on the floor at (x, y), facing -y (the camera).
`rot` turns it about z. Units: 1 = one map column (~0.85 m).
"""
import math

from mathutils import Matrix, Vector

import clay
from clay import blob, cyl, hexrgb, rbox, torus

_M = {}


def mats():
    if not _M:
        _M.update({
            'hinoki': clay.wood('hinoki', '#dc9a55', '#b87036', rough=(0.25, 0.45), coat=0.35),
            'hinoki_dark': clay.wood('hinoki_dark', '#c47e40', '#9a5a2a', rough=(0.25, 0.45), coat=0.35),
            'rattan': clay.clay('rattan_p', hexrgb('#d39a52'), rough=0.7, bump=1.0, scale=32),
            'terry': clay.clay('terry', hexrgb('#ecdcc4'), rough=0.95, bump=0.6, scale=60, sss=0.2),
            'glaze': clay.clay('glaze_grey', hexrgb('#8f98a0'), rough=0.2, coat=0.8, bump=0.35, scale=18),
            'pot_clay': clay.clay('pot_clay', hexrgb('#e8d4b0'), rough=0.6, bump=0.4, scale=14),
            'pot_base': clay.clay('pot_base', hexrgb('#a8633a'), rough=0.6, bump=0.3),
            'leaf': clay.clay('leaf_glossy', hexrgb('#4f7a2c'), rough=0.3, coat=0.5, bump=0.25, scale=10, sss=0.15),
            'leaf_light': clay.clay('leaf_light', hexrgb('#6f9a3a'), rough=0.3, coat=0.5, bump=0.25, scale=10, sss=0.15),
            'vend_cream': clay.clay('vend_cream', hexrgb('#ead8b0'), rough=0.4, coat=0.4, bump=0.15, scale=5),
            'vend_blue': clay.clay('vend_blue', hexrgb('#6f8f98'), rough=0.4, coat=0.4, bump=0.2, scale=5),
            'vend_dark': clay.clay('vend_dark', hexrgb('#4a3a30'), rough=0.6, bump=0.2),
            'vend_glow': clay.clay('vend_glow', hexrgb('#ffc56a'), emit=hexrgb('#ff9a30'), emit_strength=2.2),
            'brass': clay.clay('brass_p', hexrgb('#c9a24a'), rough=0.28, metallic=1.0, bump=0.1),
            'mat': clay.clay('goza', hexrgb('#dcc08a'), rough=0.85, bump=0.9, scale=40),
            'mat_edge': clay.clay('goza_edge', hexrgb('#c49a5c'), rough=0.85, bump=0.6, scale=30),
        })
        for i, c in enumerate(['#f2c230', '#f0a53a', '#e8d070', '#9cba3c', '#7fa83a', '#e7e0c8', '#e07a2a', '#d4462e']):
            _M[f'juice{i}'] = clay.clay(f'juice{i}', hexrgb(c), rough=0.2, bump=0.05, sss=0.4,
                                        emit=hexrgb(c), emit_strength=1.6)
    return _M


class _Group:
    """Parent everything built inside to an empty at (x, y, 0) rotated by rot."""
    def __init__(self, name, x, y, rot):
        self.name, self.x, self.y, self.rot = name, x, y, rot

    def __enter__(self):
        self.before = set(clay.bpy.data.objects)
        return self

    def __exit__(self, *a):
        bpy = clay.bpy
        new = [o for o in bpy.data.objects if o not in self.before and o.parent is None]
        e = bpy.data.objects.new(self.name, None)
        bpy.context.scene.collection.objects.link(e)
        e.location = (self.x, self.y, 0)
        e.rotation_euler = (0, 0, self.rot)
        for o in new:
            if o.type == 'LIGHT':
                o.location = (o.location[0] - self.x, o.location[1] - self.y, o.location[2])
            else:
                o.location = (o.location[0] - self.x, o.location[1] - self.y, o.location[2])
            o.parent = e


# Props are modelled around the origin, then moved into place by _Group.
def bench(name, x, y, rot=0.0, length=1.5):
    """檜の腰掛け: thick seat, slab legs at each end, a stretcher between them."""
    M = mats()
    L, D, H, T = length, 0.46, 0.5, 0.13
    with _Group(name, x, y, rot):
        rbox(f'{name}_seat', x - L / 2, y - D / 2, H - T, x + L / 2, y + D / 2, H, M['hinoki'], r=0.06, wobble=0.008)
        for s in (-1, 1):
            lx = x + s * (L / 2 - 0.2)
            for dy in (-0.13, 0.13):
                rbox(f'{name}_leg_{s}_{dy}', lx - 0.07, y + dy - 0.06, 0, lx + 0.07, y + dy + 0.06, H - T + 0.01,
                     M['hinoki_dark'], r=0.035, wobble=0.006)
            rbox(f'{name}_foot_{s}', lx - 0.075, y - 0.2, 0.08, lx + 0.075, y + 0.2, 0.17, M['hinoki_dark'], r=0.03)
        rbox(f'{name}_stretcher', x - L / 2 + 0.2, y - 0.04, 0.14, x + L / 2 - 0.2, y + 0.04, 0.24, M['hinoki'],
             r=0.03, wobble=0.004)


def basket(name, x, y, rot=0.0, z=0.0, size=1.0):
    """籐かご with two folded terry towels."""
    M = mats()
    w, d, h = 0.75 * size, 0.5 * size, 0.36 * size
    with _Group(name, x, y, rot):
        b = cyl(f'{name}_body', x, y, z, z + h, w / 2, M['rattan'], verts=40, r_top=w / 2 * 1.08)
        b.scale = (1, d / w, 1)
        rim = torus(f'{name}_rim', x, y, z + h, w / 2 * 1.08, 0.035 * size, M['rattan'], rot=(0, 0, 0))
        rim.scale = (1, d / w, 1)
        for k in range(4):  # woven courses
            zz = z + h * (0.18 + k * 0.2)
            band = torus(f'{name}_band_{k}', x, y, zz, w / 2 * (1.0 + 0.08 * (zz - z) / h) + 0.01, 0.022 * size,
                         M['rattan'], rot=(0, 0, 0))
            band.scale = (1, d / w, 1)
        for i, (zz, inset) in enumerate(((z + h - 0.02, 0.06), (z + h + 0.1 * size, 0.08))):
            rbox(f'{name}_towel_{i}', x - w / 2 + inset, y - d / 2 + 0.06, zz, x + w / 2 - inset, y + d / 2 - 0.06,
                 zz + 0.13 * size, M['terry'], r=0.06 * size, wobble=0.005)


def plant(name, x, y, rot=0.0, z=0.0, size=1.0):
    """Potted aspidistra in a cream pot with a blue-grey glaze dripping from the rim."""
    M = mats()
    s = size
    with _Group(name, x, y, rot):
        cyl(f'{name}_foot', x, y, z, z + 0.05 * s, 0.17 * s, M['pot_base'])
        blob(f'{name}_pot', x, y, z + 0.24 * s, 0.5 * s, 0.5 * s, 0.44 * s, M['pot_clay'])
        blob(f'{name}_glaze', x, y, z + 0.33 * s, 0.53 * s, 0.53 * s, 0.3 * s, M['glaze'])
        torus(f'{name}_lip', x, y, z + 0.44 * s, 0.2 * s, 0.035 * s, M['glaze'], rot=(0, 0, 0))
        cyl(f'{name}_soil', x, y, z + 0.4 * s, 0.45 * s, 0.19 * s, M['vend_dark'])
        for i in range(9):
            a = i * 2.4 + 0.3
            tilt = 0.55 + (i % 3) * 0.2
            length = (0.7 + (i % 4) * 0.1) * s
            lf = blob(f'{name}_leaf_{i}', x, y, z + 0.45 * s, 0.2 * s, 0.035 * s, length,
                      M['leaf'] if i % 2 else M['leaf_light'])
            # lean each leaf outward from the pot centre; its base stays in the soil
            R = Matrix.Rotation(tilt, 3, Vector((-math.sin(a), math.cos(a), 0))) @ Matrix.Rotation(a + math.pi / 2, 3, 'Z')
            lf.rotation_euler = R.to_euler()
            tip = R @ Vector((0, 0, 1))
            lf.location += tip * (length * 0.45)


def vending(name, x, y, rot=0.0):
    """Retro clay vending machine with lit bottles (it is also a light source)."""
    M = mats()
    W, D, H = 0.95, 0.6, 1.95
    with _Group(name, x, y, rot):
        rbox(f'{name}_body', x - W / 2, y - D / 2, 0.08, x + W / 2, y + D / 2, H, M['vend_cream'], r=0.1, wobble=0.006)
        rbox(f'{name}_band', x - W / 2 - 0.01, y - D / 2 - 0.01, 0.08, x + W / 2 + 0.01, y + D / 2 + 0.01, 0.62,
             M['vend_blue'], r=0.08, wobble=0.006)
        for s in (-1, 1):
            rbox(f'{name}_foot_{s}', x + s * 0.32 - 0.08, y - 0.2, 0, x + s * 0.32 + 0.08, y + 0.2, 0.1, M['vend_dark'], r=0.03)
        wx0, wx1, wz0, wz1 = x - 0.36, x + 0.36, 0.95, 1.8
        rbox(f'{name}_window', wx0, y - D / 2 - 0.02, wz0, wx1, y - D / 2 + 0.05, wz1, M['vend_glow'], r=0.04)
        for k, zz in enumerate((1.05, 1.32, 1.58)):
            rbox(f'{name}_shelf_{k}', wx0, y - D / 2 - 0.08, zz - 0.02, wx1, y - D / 2 + 0.02, zz, M['brass'], r=0.01)
            for i in range(5):
                bx = wx0 + 0.09 + i * 0.135
                c = M[f'juice{(k * 3 + i) % 8}']
                cyl(f'{name}_bottle_{k}_{i}', bx, y - D / 2 - 0.06, zz, zz + 0.17, 0.045, c, verts=16, r_top=0.03)
                cyl(f'{name}_cap_{k}_{i}', bx, y - D / 2 - 0.06, zz + 0.17, zz + 0.2, 0.025, M['brass'], verts=12)
        rbox(f'{name}_coin', x + 0.18, y - D / 2 - 0.04, 0.72, x + 0.36, y - D / 2 + 0.02, 0.88, M['brass'], r=0.03)
        rbox(f'{name}_slot', x - 0.3, y - D / 2 - 0.05, 0.22, x + 0.2, y - D / 2 + 0.02, 0.4, M['vend_dark'], r=0.04)
        clay.point_light(f'{name}_light', (x, y - D / 2 - 0.5, 1.4), 25, color=(1, 0.85, 0.55), radius=0.4)


def mat(name, x, y, w=1.8, d=0.6, rot=0.0):
    """Woven goza mat lying on the floor."""
    M = mats()
    with _Group(name, x, y, rot):
        rbox(f'{name}_body', x - w / 2, y - d / 2, 0.06, x + w / 2, y + d / 2, 0.1, M['mat'], r=0.02, wobble=0.003)
        for s in (-1, 1):
            rbox(f'{name}_edge_{s}', x - w / 2, y + s * d / 2 - 0.04, 0.06, x + w / 2, y + s * d / 2 + 0.04, 0.11,
                 M['mat_edge'], r=0.02)


def _wash_mats():
    """Materials shared by the wash station and the stool."""
    mats()
    if 'tile_w' not in _M:
        _M['tile_w'] = clay.clay('ws_tile', hexrgb('#eef0ea'), rough=0.18, coat=0.9, bump=0.12, scale=6)
        _M['ws_top'] = clay.clay('ws_top', hexrgb('#78b8c2'), rough=0.15, coat=1.0, bump=0.4, scale=5)
        _M['mirror'] = clay.clay('ws_mirror', hexrgb('#c9dde0'), rough=0.03, metallic=0.9, bump=0.0)
        _M['chrome'] = clay.clay('ws_chrome', hexrgb('#d8dcdc'), rough=0.12, metallic=1.0, bump=0.0)
        _M['stool'] = clay.clay('ws_stool', hexrgb('#e8c77e'), rough=0.35, coat=0.5, bump=0.2)
        _M['red'] = clay.clay('ws_red', hexrgb('#c8483a'), rough=0.3, coat=0.6)
        _M['blue'] = clay.clay('ws_blue', hexrgb('#3f6fb0'), rough=0.3, coat=0.6)
        _M['bottle_a'] = clay.clay('ws_bottle_a', hexrgb('#f2efe4'), rough=0.2, coat=0.8, bump=0.03)
        _M['bottle_b'] = clay.clay('ws_bottle_b', hexrgb('#8fb36a'), rough=0.2, coat=0.8, bump=0.03)


def wash_station(name, x, y, rot=0.0, width=1.5):
    """洗い場 one place: tiled counter, mirror, red/blue taps + spigot, bottles, bucket. The stool is
    its own prop (`stool`) so the hero can sit on it.
    Faces -y. Returns world points the game needs: {'tap': spigot tip, 'bucket': bucket rim}."""
    M = mats()
    W, Dp = width, 0.55
    by = y + Dp / 2                      # back edge (against a wall)
    extra = {}
    _wash_mats()
    with _Group(name, x, y, rot):
        rbox(f'{name}_counter', x - W / 2, y - Dp / 2, 0, x + W / 2, by, 0.55, M['tile_w'], r=0.05)
        for i in range(int(W / 0.25)):
            rbox(f'{name}_ctile_{i}', x - W / 2 + 0.03 + i * 0.25, y - Dp / 2 - 0.02, 0.06,
                 x - W / 2 + (i + 1) * 0.25 - 0.03, y - Dp / 2, 0.5, M['tile_w'], r=0.015)
        rbox(f'{name}_top', x - W / 2 - 0.03, y - Dp / 2 - 0.05, 0.55, x + W / 2 + 0.03, by, 0.65, M['ws_top'], r=0.04)
        rbox(f'{name}_back', x - W / 2, by - 0.08, 0.65, x + W / 2, by, 2.55, M['tile_w'], r=0.03)
        rbox(f'{name}_mframe', x - 0.5, by - 0.12, 1.25, x + 0.5, by - 0.07, 2.45, M['hinoki'], r=0.04)
        rbox(f'{name}_mirror', x - 0.42, by - 0.14, 1.33, x + 0.42, by - 0.11, 2.37, M['mirror'], r=0.02)
        rbox(f'{name}_shelf', x - 0.6, by - 0.3, 1.08, x + 0.6, by - 0.08, 1.14, M['chrome'], r=0.02)
        for i, (dx, mat) in enumerate(((-0.42, M['bottle_a']), (-0.27, M['bottle_b']), (0.4, M['bottle_a']))):
            cyl(f'{name}_bottle_{i}', x + dx, by - 0.19, 1.14, 1.42, 0.06, mat, verts=14, r_top=0.045)
            cyl(f'{name}_pump_{i}', x + dx, by - 0.19, 1.42, 1.5, 0.02, M['chrome'], verts=8)
        for dx, mat in ((-0.22, M['red']), (0.22, M['blue'])):
            cyl(f'{name}_tap_{dx}', x + dx, by - 0.2, 0.65, 0.9, 0.035, M['chrome'], verts=12)
            cyl(f'{name}_knob_{dx}', x + dx, by - 0.2, 0.9, 0.96, 0.085, mat, verts=12)
        rbox(f'{name}_spigot', x - 0.035, by - 0.48, 0.92, x + 0.035, by - 0.12, 0.98, M['chrome'], r=0.03)
        cyl(f'{name}_spigot_tip', x, by - 0.46, 0.86, 0.94, 0.04, M['chrome'], verts=12)
        cyl(f'{name}_bucket', x, y - 0.12, 0.65, 0.84, 0.18, M['stool'], verts=24, r_top=0.21)
        extra['tap'], extra['bucket'] = (x, by - 0.46, 0.86), (x, y - 0.12, 0.8)
    # world positions after the group's rotation about (x, y)
    c, s = math.cos(rot), math.sin(rot)
    return {k: (x + (px - x) * c - (py - y) * s, y + (px - x) * s + (py - y) * c, pz) for k, (px, py, pz) in extra.items()}


def stool(name, x, y, rot=0.0, height=0.42):
    """黄色い風呂椅子: a separate object so it can be drawn in front of / behind the hero.
    Returns the seat-top world point (where a sitting hero's hips go)."""
    _wash_mats()
    M = _M
    with _Group(name, x, y, rot):
        rbox(f'{name}_seat', x - 0.28, y - 0.24, height - 0.1, x + 0.28, y + 0.24, height, M['stool'], r=0.06)
        for dx in (-0.2, 0.2):
            rbox(f'{name}_leg_{dx}', x + dx - 0.05, y - 0.21, 0, x + dx + 0.05, y + 0.21, height - 0.09, M['stool'], r=0.03)
    return (x, y, height)
