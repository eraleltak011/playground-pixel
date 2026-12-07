"""玄関・番台 (entry) — clay diorama built entirely from code.

Run:  blender --background --python blender/entry.py -- [--preview]
Outputs (relative to demo/):
  game/public/art/entry.webp     background, 1440x811
  game/public/maps/entry.json    projection / blocked / spots derived from this scene
  out/entry.png                  raw transparent render (for review)
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import clay  # noqa: E402
import props  # noqa: E402
from clay import blob, cyl, hexrgb, rbox, torus  # noqa: E402

DEMO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
PREVIEW = '--preview' in sys.argv
COLS, ROWS = 14, 11
WALL_H = 5.8
BG = '#d8735a'

scene = clay.reset_scene()
clay.setup_render(scene, samples=16 if PREVIEW else 96)
if PREVIEW:
    scene.render.resolution_percentage = 50

# ---------------------------------------------------------------- palette
M = clay.palette()
SHOE = [clay.clay(f'shoe{i}', hexrgb(c), bump=0.15) for i, c in
        enumerate(['#f2ead9', '#e8a33a', '#5a6fb0', '#d8685a'])]

blocking = []  # (id, x0, y0, x1, y1) world footprints that stop walking


def block(oid, x0, y0, x1, y1):
    blocking.append((oid, x0, y0, x1, y1))


class group:
    """Parent everything created inside the block to an empty, then rotate it about pivot."""
    def __init__(self, name, pivot, rot_z_deg):
        self.name, self.pivot, self.rot = name, pivot, math.radians(rot_z_deg)

    def __enter__(self):
        self.before = set(clay.bpy.data.objects)
        return self

    def __exit__(self, *a):
        bpy_ = clay.bpy
        new = [o for o in bpy_.data.objects if o not in self.before]
        e = bpy_.data.objects.new(self.name, None)
        scene.collection.objects.link(e)
        e.location = self.pivot
        for o in new:
            o.location = [o.location[i] - self.pivot[i] for i in range(3)]
            o.parent = e
        e.rotation_euler = (0, 0, self.rot)
        self.objects = new

    def footprint(self, x0, y0, x1, y1):
        c, s_ = math.cos(self.rot), math.sin(self.rot)
        pts = []
        for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1)):
            dx, dy = x - self.pivot[0], y - self.pivot[1]
            pts.append((self.pivot[0] + dx * c - dy * s_, self.pivot[1] + dx * s_ + dy * c))
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        return min(xs), min(ys), max(xs), max(ys)


# ---------------------------------------------------------------- floor
rbox('floor_base', -0.1, -0.1, -0.25, COLS + 0.1, ROWS + 0.1, 0.0, M['grout'], r=0.03)
for c in range(COLS):
    for r in range(ROWS):
        y0 = ROWS - r - 1
        m = M['tile_a'] if (c + r) % 2 == 0 else M['tile_b']
        h = 0.05 + clay.RNG.uniform(0, 0.015)
        rbox(f'tile_{c}_{r}', c + 0.035, y0 + 0.035, 0, c + 0.965, y0 + 0.965, h, m, r=0.045, wobble=0.006)

# ---------------------------------------------------------------- back wall with doorway
# Scale: the hero is ~2 cells tall at the back row, so 1 cell ~ 0.85 m.
DOOR_X0, DOOR_X1, DOOR_H = 6.0, 8.0, 4.2  # 2 cells: a sento doorway, not a hall
BY0, BY1 = ROWS, ROWS + 0.3
MID = 2.1  # height of the horizontal mid rail (koshi-nuki)
rbox('back_wall_l', -0.3, BY0, 0, DOOR_X0, BY1, WALL_H, M['plaster'], r=0.04)
rbox('back_wall_r', DOOR_X1, BY0, 0, COLS + 0.3, BY1, WALL_H, M['plaster'], r=0.04)
rbox('back_wall_top', DOOR_X0, BY0, DOOR_H, DOOR_X1, BY1, WALL_H, M['plaster'], r=0.04)
for x in (-0.15, 2.8, DOOR_X0 - 0.14, DOOR_X1 + 0.14, 11.2, COLS + 0.15):
    rbox(f'post_{x}', x - 0.17, BY0 - 0.1, 0, x + 0.17, BY0 + 0.05, WALL_H, M['wood'], r=0.06, wobble=0.005)
for z, t in ((DOOR_H, 0.22), (WALL_H - 0.16, 0.26), (0.0, 0.18)):
    rbox(f'beam_{z}', -0.3, BY0 - 0.12, z, COLS + 0.3, BY0 + 0.03, z + t, M['wood'], r=0.06, wobble=0.005)
rbox('beam_mid_l', -0.3, BY0 - 0.07, MID, DOOR_X0, BY0 + 0.03, MID + 0.15, M['wood'], r=0.05)
rbox('beam_mid_r', DOOR_X1, BY0 - 0.07, MID, COLS + 0.3, BY0 + 0.03, MID + 0.15, M['wood'], r=0.05)

# corridor beyond the noren (warm and bright, reads as "go here")
CD = ROWS + 3.0
rbox('corr_floor', DOOR_X0, BY1, 0.0, DOOR_X1, CD, 0.12, M['wood_light'], r=0.03)
for i in range(int((DOOR_X1 - DOOR_X0) / 0.5)):
    x = DOOR_X0 + i * 0.5
    rbox(f'plank_{i}', x + 0.02, BY1, 0.12, x + 0.48, CD, 0.16, M['wood_light'], r=0.02, wobble=0.003)
rbox('corr_back', DOOR_X0 - 0.3, CD, 0, DOOR_X1 + 0.3, CD + 0.3, DOOR_H + 0.4, M['plaster'], r=0.04)
rbox('corr_l', DOOR_X0 - 0.3, BY1, 0, DOOR_X0, CD, DOOR_H + 0.4, M['plaster'], r=0.03)
rbox('corr_r', DOOR_X1, BY1, 0, DOOR_X1 + 0.3, CD, DOOR_H + 0.4, M['plaster'], r=0.03)
for i in range(int((DOOR_X1 - DOOR_X0) / 0.44)):  # lattice screen at the far end, garden light behind
    x = DOOR_X0 + 0.25 + i * 0.44
    rbox(f'lattice_{i}', x - 0.05, CD - 0.15, 0.16, x + 0.05, CD - 0.05, 2.4, M['wood'], r=0.02)
for z in (0.9, 1.7, 2.4):
    rbox(f'lattice_rail_{z}', DOOR_X0, CD - 0.2, z, DOOR_X1, CD - 0.03, z + 0.1, M['wood'], r=0.03)
rbox('corr_glow', DOOR_X0, CD - 0.02, 0.16, DOOR_X1, CD + 0.0, 2.5, M['lamp'], r=0.01)
clay.point_light('corr_light', (7, ROWS + 1.5, DOOR_H - 0.3), 320, color=(1, 0.75, 0.45), radius=0.6)

# noren: indigo, split in two, with a white ♨ emblem
NZ = DOOR_H - 0.12
clay.noren('noren', DOOR_X0, DOOR_X1, BY0 - 0.25, NZ, 1.6, M['indigo'], M['wood_light'], M['paper'],
           label_mat=M['white'], panels=2, emblem='onsen')

# wall lanterns (emissive)
for x in (2.2, 12.2):
    rbox(f'lantern_{x}', x - 0.3, BY0 - 0.32, 3.0, x + 0.3, BY0 - 0.02, 3.8, M['wood_dark'], r=0.05)
    rbox(f'lantern_glow_{x}', x - 0.23, BY0 - 0.34, 3.08, x + 0.23, BY0 - 0.05, 3.72, M['lamp'], r=0.04)
    clay.point_light(f'lantern_light_{x}', (x, BY0 - 0.55, 3.4), 140, color=(1, 0.66, 0.34), radius=0.45)

# ---------------------------------------------------------------- side walls (cut-away diorama)
for side, (x0, x1) in (('l', (-0.3, 0.0)), ('r', (COLS, COLS + 0.3))):
    rbox(f'side_wall_{side}', x0, -0.15, 0, x1, ROWS + 0.3, WALL_H, M['plaster'], r=0.04)
    xi = x1 if side == 'l' else x0
    sgn = 1 if side == 'l' else -1
    for y in (-0.05, 3.7, 7.4):
        rbox(f'side_post_{side}_{y}', min(xi - 0.03 * sgn, xi + 0.12 * sgn), y - 0.16, 0,
             max(xi - 0.03 * sgn, xi + 0.12 * sgn), y + 0.16, WALL_H, M['wood'], r=0.06)
    for z, t in ((WALL_H - 0.16, 0.26), (0.0, 0.18), (MID, 0.15)):
        rbox(f'side_beam_{side}_{z}', min(xi, xi + 0.12 * sgn), -0.15, z, max(xi, xi + 0.12 * sgn), ROWS + 0.3, z + t,
             M['wood'], r=0.05)
# lattice transom window high on the left wall
for i in range(10):
    y = 4.4 + i * 0.32
    rbox(f'transom_{i}', 0.0, y - 0.05, 3.5, 0.1, y + 0.05, 4.6, M['wood_dark'], r=0.02)
rbox('transom_glow', -0.02, 4.2, 3.5, 0.01, 7.5, 4.6, M['lamp'], r=0.01)

# roof: overlapping clay kawara along the top edges
for row, (dy, dz) in enumerate(((0.55, 0.0), (0.0, 0.2))):
    for i in range(32):
        x = -0.6 + i * 0.48 + row * 0.24
        blob(f'roof_back_{row}_{i}', x, ROWS + 0.15 + dy, WALL_H + 0.15 + dz, 0.6, 0.85, 0.36, M['roof'],
             rot=(0.25, 0, 0))
for side, x, rz in (('l', -0.25, -0.25), ('r', COLS + 0.25, 0.25)):
    for i in range(25):
        y = ROWS + 0.2 - i * 0.48
        blob(f'roof_{side}_{i}', x, y, WALL_H + 0.17, 0.85, 0.6, 0.36, M['roof'], rot=(0, rz, 0))

# ---------------------------------------------------------------- front low walls + stones
FRONT_H = 0.8
for side, (x0, x1) in (('l', (-0.3, 4.6)), ('r', (9.4, COLS + 0.3))):
    rbox(f'front_wall_{side}', x0, 0.05, 0, x1, 0.4, FRONT_H, M['plaster'], r=0.05)
    rbox(f'front_cap_{side}', x0 - 0.05, 0.0, FRONT_H, x1 + 0.05, 0.45, FRONT_H + 0.14, M['wood'], r=0.06)
    for x in (x0 + 0.15, (x0 + x1) / 2, x1 - 0.15):
        rbox(f'front_post_{side}_{x}', x - 0.14, -0.02, 0, x + 0.14, 0.38, FRONT_H, M['wood'], r=0.05)
    n = int((x1 - x0) / 0.62)
    for i in range(n):
        x = x0 + 0.31 + i * (x1 - x0) / n
        blob(f'stone_{side}_{i}', x, -0.15, 0.14, 0.62, 0.4, 0.34, M['stone'],
             rot=(0, 0, clay.RNG.uniform(-0.1, 0.1)))
    block(f'front-{side}', max(x0, 0), 0, min(x1, COLS), 0.45)

# ---------------------------------------------------------------- shoe cubbies (back-left, facing the room)
CX0, CX1, CY0, CY1, CH = 0.25, 3.75, 9.85, 10.95, 1.6
BAYS, LEVELS = 4, 4
rbox('cubby_back', CX0, CY1 - 0.08, 0, CX1, CY1, CH, M['wood'], r=0.03)
for k in range(LEVELS + 1):
    z = k * (CH - 0.1) / LEVELS
    rbox(f'cubby_shelf_{k}', CX0, CY0, z, CX1, CY1, z + 0.1, M['wood'], r=0.035)
for i in range(BAYS + 1):
    x = CX0 + i * (CX1 - CX0) / BAYS
    rbox(f'cubby_div_{i}', x - 0.05, CY0, 0, x + 0.05, CY1, CH, M['wood'], r=0.035)
for level in range(LEVELS):
    z = level * (CH - 0.1) / LEVELS + 0.1
    for bay in range(BAYS):
        x = CX0 + (bay + 0.5) * (CX1 - CX0) / BAYS
        if (level, bay) in ((3, 2), (1, 0)):
            continue  # a couple of empty cubbies
        mat = SHOE[(level * 3 + bay) % 4]
        for k, dx in enumerate((-0.19, 0.19)):
            blob(f'shoe_{level}_{bay}_{k}', x + dx, CY0 + 0.45, z + 0.1, 0.32, 0.62, 0.2, mat)
block('shoe-cubbies', CX0, CY0, CX1, CY1)
# vase with blossoms + folded towels on top
cyl('vase', 0.85, 10.4, CH, CH + 0.45, 0.2, M['celadon'], r_top=0.11)
for i in range(11):
    a = i * 2.4
    blob(f'blossom_{i}', 0.85 + 0.3 * math.cos(a), 10.4 + 0.18 * math.sin(a), CH + 0.7 + 0.14 * math.sin(a * 1.7),
         0.17, 0.17, 0.15, M['pink'])
props.basket('cubby_basket', 2.75, 10.4, z=CH, size=0.8)
# tatami mat in front of the cubbies
rbox('mat', 0.6, 8.3, 0.06, 2.4, 9.3, 0.11, M['tatami'], r=0.03)
for (x0, y0, x1, y1) in ((0.6, 8.3, 2.4, 8.4), (0.6, 9.2, 2.4, 9.3)):
    rbox(f'mat_edge_{y0}', x0, y0, 0.06, x1, y1, 0.12, M['tatami_edge'], r=0.02)

# ---------------------------------------------------------------- reception counter (cols 9-13, rows 0-1)
DX0, DX1, DY0, DY1, DH = 9.25, 13.9, 9.25, 10.75, 1.25
rbox('desk_body', DX0, DY0 + 0.1, 0.1, DX1, DY1, DH - 0.06, M['wood'], r=0.08)
for i in range(13):
    x = DX0 + 0.12 + i * (DX1 - DX0 - 0.24) / 12
    rbox(f'desk_slat_{i}', x - 0.035, DY0 + 0.04, 0.22, x + 0.035, DY0 + 0.12, DH - 0.2, M['wood_dark'], r=0.02)
rbox('desk_top', DX0 - 0.08, DY0 - 0.05, DH - 0.08, DX1 + 0.02, DY1 + 0.05, DH + 0.04, M['wood_light'], r=0.06)
rbox('desk_kick', DX0 + 0.05, DY0 + 0.05, 0.0, DX1, DY1, 0.14, M['wood_dark'], r=0.04)
for x in (DX0 + 0.3, DX1 - 0.3):
    blob(f'desk_foot_{x}', x, DY0 + 0.1, 0.05, 0.22, 0.22, 0.12, M['wood_dark'])
block('reception-desk', DX0 - 0.08, DY0 - 0.05, COLS, ROWS)
# bell, ledger, potted plant
BELL = (10.7, 9.95, DH + 0.04)
cyl('bell_base', BELL[0], BELL[1], DH + 0.04, DH + 0.09, 0.2, M['wood_dark'])
blob('bell', BELL[0], BELL[1], DH + 0.12, 0.3, 0.3, 0.3, M['brass'])
blob('bell_knob', BELL[0], BELL[1], DH + 0.29, 0.07, 0.07, 0.07, M['brass'])
rbox('ledger_cover', 11.6, 9.7, DH + 0.04, 12.5, 10.3, DH + 0.07, M['wood_dark'], r=0.02)
for i, x0 in enumerate((11.63, 12.06)):
    p = rbox(f'ledger_page_{i}', x0, 9.74, DH + 0.07, x0 + 0.41, 10.26, DH + 0.11, M['paper'], r=0.02)
    p.rotation_euler = (0, 0.06 if i == 0 else -0.06, 0)
props.plant('counter_plant', 13.25, 10.15, z=DH + 0.04, size=0.62)
props.mat('noren_mat', 7.0, ROWS - 0.5, w=1.8, d=0.55)

# ---------------------------------------------------------------- lights + camera
clay.sun('key', (math.radians(50), math.radians(-18), math.radians(-38)), 5.0, angle=8)
clay.area_light('fill', (7, 2, 9), (math.radians(20), 0, 0), 12, 220, color=(1, 0.86, 0.72))
clay.area_light('rim', (7, ROWS + 1, 6), (math.radians(-35), 0, 0), 8, 250, color=(1, 0.8, 0.6))
cam = clay.camera_look(scene, (7.0, -13.0, 9.6), (7.0, 7.0, 1.6), lens=36)
fit, fit_err = clay.fit_camera(scene, cam, [(0, ROWS, 0), (COLS, ROWS, 0), (COLS, 0, 0), (0, 0, 0)],
                               clay.source_map('entry')['projection'],
                               dict(cx=7.0, cy=-13.0, cz=9.6, tx=7.0, ty=7.0, tz=1.6, lens=36))
print('CAMERA FIT', {k: round(v, 3) for k, v in fit.items()}, 'err', fit_err)

# ---------------------------------------------------------------- map JSON (derived, not hand-measured)
proj = [clay.to_screen(scene, cam, p) for p in ((0, ROWS, 0), (COLS, ROWS, 0), (COLS, 0, 0), (0, 0, 0))]
blocked = [{'id': oid, 'rect': clay.cells_of(ROWS, COLS, *fp)} for oid, *fp in blocking]
for oid, x0, y0, x1, y1 in list(blocking):
    if oid.startswith('front-'):
        rows = clay.cutaway_rows(scene, cam, ROWS, (x0 + x1) / 2, ((x0 + x1) / 2, 0.45, FRONT_H + 0.14))
        c0, c1 = math.floor(x0 + 0.05), math.ceil(x1 - 0.05)
        if rows:
            blocked.append({'id': f'{oid}-cutaway', 'rect': [c0, min(rows), c1 - c0, ROWS - min(rows)]})

src = clay.source_map('entry')
data = {
    'schemaVersion': 1, 'id': 'entry', 'title': src['title'], 'description': src['description'],
    'cols': COLS, 'rows': ROWS, 'spawn': [7, 10], 'projection': proj, 'blocked': blocked,
    'spots': [dict(sp, at=[2, 2]) if sp['id'] == 'shoe-shelf' else dict(sp, at=[7, 0]) if sp['id'] == 'noren' else sp
              for sp in src['spots']],
    'water': [],
}
bell = clay.to_screen(scene, cam, (BELL[0], BELL[1], DH + 0.42))
meta = {
    'openings': {
        'noren': clay.screen_box(scene, cam, [(DOOR_X0 + 0.1, BY0, 0), (DOOR_X1 - 0.1, BY0, NZ - 1.25)]),
        'entry': clay.screen_box(scene, cam, [(5, 0, 0), (9, 1, 0)]),
    },
    'anchors': {'entryBell': [round(bell[0] * 1440), round(bell[1] * 811)]},
}
print('PROJECTION', proj)
print('BLOCKED', blocked)
print('META', meta)
clay.write_outputs('entry', 'entry', scene, data, meta, BG, PREVIEW)
