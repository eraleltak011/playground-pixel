"""露天風呂 (outdoor) — clay diorama built entirely from code. Entered from the big bath.

Left: a rock pool fed by a stone spout. Back: bamboo fence, cherry tree, stone lantern, a pine,
the garden gate, and a sunset sky with hills. Right: a bench with towels and a bucket.
Front: the glass door back into the bath.

Run:  blender --background --python blender/outdoor.py -- [--preview]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import clay  # noqa: E402
import props  # noqa: E402
from clay import blob, cyl, rbox  # noqa: E402

PREVIEW = '--preview' in sys.argv
COLS, ROWS = 11, 10
D = ROWS
SIDE_H = 2.6
BG = '#d8735a'

scene = clay.reset_scene()
clay.setup_render(scene, samples=16 if PREVIEW else 96)
if PREVIEW:
    scene.render.resolution_percentage = 50
M = clay.palette()
P = props.mats()
C = lambda name, h, **kw: clay.clay(name, clay.hexrgb(h), **kw)  # noqa: E731
M.update({
    'flag_a': C('flag_a', '#b9ada2', rough=0.3, coat=0.6, bump=0.6, scale=4),
    'flag_b': C('flag_b', '#a89a8f', rough=0.3, coat=0.6, bump=0.6, scale=4),
    'gravel': C('gravel', '#8f8478', rough=0.9, bump=1.0, scale=40),
    'rock': C('o_rock', '#9a918a', rough=0.55, bump=0.8, scale=3),
    'rock_wet': C('o_rock_wet', '#7a716c', rough=0.2, coat=0.8, bump=0.8, scale=3),
    'hot': C('o_hot', '#6fc6c4', rough=0.03, coat=1.0, bump=0.05, sss=0.0),
    'pool_floor': C('pool_floor', '#4f9a9c', rough=0.5, bump=0.6, scale=4),
    'bamboo': C('o_bamboo', '#c9b36a', rough=0.5, coat=0.3, bump=0.3),
    'pine': C('o_pine', '#4f7a3a', bump=0.6, scale=10, sss=0.1),
    'pine_b': C('o_pine_b', '#6a9444', bump=0.6, scale=10, sss=0.1),
    'trunk': C('o_trunk', '#7a5238', bump=0.8, scale=8),
    'sky_lo': clay.clay('sky_lo', clay.hexrgb('#f6b27a'), emit=clay.hexrgb('#ffa060'), emit_strength=1.4),
    'sky_hi': clay.clay('sky_hi', clay.hexrgb('#b98ab0'), emit=clay.hexrgb('#a77aa8'), emit_strength=1.0),
    'hill': C('hill', '#6d6a8a', rough=0.9, bump=0.3),
    'hill_b': C('hill_b', '#57577a', rough=0.9, bump=0.3),
})
blocking = []

# ---------------------------------------------------------------- ground: wet flagstones in gravel
rbox('ground', -0.1, -0.1, -0.25, COLS + 0.1, D + 0.6, 0.0, M['gravel'], r=0.03)
for j in range(int(D / 0.85) + 1):
    for i in range(-1, int(COLS / 0.85) + 1):
        x = i * 0.85 + (0.42 if j % 2 else 0) + clay.RNG.uniform(-0.08, 0.08)
        y = j * 0.85 + clay.RNG.uniform(-0.08, 0.08)
        if 0.2 < x < COLS - 0.2 and 0.2 < y < D - 0.2:
            blob(f'flag_{j}_{i}', x, y, 0.03, 0.74, 0.66, 0.1, M['flag_a'] if (i + j) % 3 else M['flag_b'],
                 rot=(0, 0, clay.RNG.uniform(0, 3)))

# ---------------------------------------------------------------- rock pool (left) + stone spout
PX, PY, RX, RY = 2.75, 7.3, 2.45, 2.55        # ellipse centre / radii
WZ = 0.28
cyl('pool_floor', PX, PY, -0.2, 0.05, 1.0, M['pool_floor'], verts=48).scale = (RX * 0.95, RY * 0.95, 1)
cyl('pool_water', PX, PY, 0.05, WZ, 1.0, M['hot'], verts=48).scale = (RX * 0.93, RY * 0.93, 1)
for i in range(22):
    a = i / 22 * math.tau
    s = 0.85 + 0.3 * abs(math.sin(i * 1.7))
    blob(f'pool_rock_{i}', PX + RX * math.cos(a), PY + RY * math.sin(a), 0.22 * s,
         0.95 * s, 0.75 * s, 0.6 * s, M['rock_wet'] if i % 3 else M['rock'], rot=(0, 0, a + 0.3))
for i in range(6):                                            # moss tufts on the rim
    a = 0.4 + i * 0.9
    blob(f'pool_moss_{i}', PX + RX * 1.05 * math.cos(a), PY + RY * 1.05 * math.sin(a), 0.5, 0.45, 0.35, 0.18, M['moss'])
SPX, SPY = 0.7, 8.9
rbox('spout_block', SPX - 0.6, SPY - 0.6, 0, SPX + 0.5, SPY + 0.6, 2.0, M['rock'], r=0.18, wobble=0.015)
blob('spout_cap', SPX - 0.05, SPY, 2.05, 1.3, 1.3, 0.5, M['rock'])
rbox('spout_lip', SPX + 0.3, SPY - 0.2, 1.45, SPX + 1.0, SPY + 0.2, 1.58, M['rock'], r=0.05)
rbox('spout_groove', SPX + 0.3, SPY - 0.12, 1.56, SPX + 1.0, SPY + 0.12, 1.6, M['hot'], r=0.03)
MOUTH, IMPACT = (SPX + 1.0, SPY, 1.52), (SPX + 1.8, SPY - 0.3, WZ)
blocking.append(('rock-pool', 0.0, PY - RY - 0.5, PX + RX + 0.45, D))

# ---------------------------------------------------------------- back: bamboo fence, gate, trees, lantern, sky
FY = D + 0.35
for i in range(int((COLS + 0.6) / 0.22)):
    x = -0.3 + i * 0.22
    if 7.9 < x < 10.1:
        continue
    cyl(f'fence_{i}', x, FY, 0, 2.7 + 0.12 * math.sin(i * 1.9), 0.09, M['bamboo'], verts=10)
for z in (0.9, 2.0):
    rbox(f'fence_rail_{z}', -0.3, FY - 0.14, z, COLS + 0.3, FY - 0.08, z + 0.08, M['trunk'], r=0.03)
GX0, GX1 = 8.0, 10.0                                          # garden gate (spot [9,0])
for x in (GX0, GX1):
    rbox(f'gate_post_{x}', x - 0.14, FY - 0.14, 0, x + 0.14, FY + 0.14, 3.2, M['wood'], r=0.05)
rbox('gate_lintel', GX0 - 0.35, FY - 0.16, 3.05, GX1 + 0.35, FY + 0.16, 3.3, M['wood'], r=0.05)
for k in range(2):
    x0 = GX0 + 0.14 + k * (GX1 - GX0 - 0.28) / 2
    rbox(f'gate_door_{k}', x0 + 0.02, FY - 0.05, 0.1, x0 + (GX1 - GX0 - 0.28) / 2 - 0.02, FY + 0.05, 2.6,
         M['wood_light'], r=0.03)
    for z in (0.6, 1.9):
        rbox(f'gate_bar_{k}_{z}', x0 + 0.05, FY - 0.09, z, x0 + (GX1 - GX0 - 0.28) / 2 - 0.05, FY - 0.04, z + 0.12,
             M['wood'], r=0.02)
# sky and hills behind everything
rbox('sky_low', -12, D + 4.0, -2, COLS + 12, D + 4.1, 3.2, M['sky_lo'], r=0.02)
rbox('sky_high', -12, D + 4.0, 3.2, COLS + 12, D + 4.1, 14.0, M['sky_hi'], r=0.02)
for i, (x, w, h, mat) in enumerate(((1.0, 5, 3.6, 'hill'), (6.5, 6, 4.2, 'hill_b'), (11.0, 5, 3.4, 'hill'))):
    blob(f'hill_{i}', x, D + 3.6, 1.6, w, 0.6, h, M[mat])
for i in range(9):                                            # treeline above the fence
    blob(f'treeline_{i}', -0.5 + i * 1.5, D + 2.2, 2.8 + 0.3 * math.sin(i * 1.3), 1.8, 0.9, 1.3,
         M['pine'] if i % 2 else M['pine_b'])
# cherry tree (back left)
cyl('sakura_trunk', 1.5, D + 0.9, 0, 2.6, 0.16, M['trunk'], verts=10, r_top=0.08)
for i in range(34):
    a, rr = i * 2.39, 0.3 + (i % 5) * 0.18
    blob(f'sakura_{i}', 1.5 + 1.0 * rr * math.cos(a), D + 0.8 + 0.45 * math.sin(a), 2.9 + 0.6 * math.sin(a * 1.3),
         0.62, 0.52, 0.48, M['pink'] if i % 3 else M['blossom_white'])
# stone lantern
LX, LY = 4.6, D + 0.2
cyl('slantern_base', LX, LY, 0.0, 0.3, 0.36, M['rock'], verts=8)
cyl('slantern_pole', LX, LY, 0.3, 1.0, 0.12, M['rock'], verts=8)
rbox('slantern_box', LX - 0.3, LY - 0.3, 1.0, LX + 0.3, LY + 0.3, 1.55, M['rock'], r=0.05)
rbox('slantern_fire', LX - 0.18, LY - 0.32, 1.08, LX + 0.18, LY + 0.2, 1.47, M['lamp'], r=0.03)
cyl('slantern_roof', LX, LY, 1.55, 1.85, 0.55, M['rock'], verts=8, r_top=0.08)
clay.point_light('slantern_light', (LX, LY - 0.7, 1.3), 60, color=(1, 0.66, 0.34), radius=0.3)
# pine (back centre-right)
PNX, PNY = 6.6, D - 0.35
cyl('pine_trunk', PNX, PNY, 0, 2.6, 0.2, M['trunk'], verts=10, r_top=0.12)
for i, (dx, dz, s) in enumerate(((-1.0, 2.6, 1.0), (0.7, 3.0, 0.9), (-0.1, 3.5, 0.8), (1.3, 2.3, 0.7), (-1.6, 2.1, 0.7))):
    for k in range(7):
        a = k * 0.9
        blob(f'pine_pad_{i}_{k}', PNX + dx + 0.45 * s * math.cos(a), PNY + 0.25 * math.sin(a),
             dz + 0.08 * math.sin(a * 2), 0.6 * s, 0.5 * s, 0.38 * s, M['pine'] if (i + k) % 2 else M['pine_b'])
for i, (x, y) in enumerate(((5.4, D - 0.4), (7.8, D - 0.5), (3.6, D - 0.3))):   # rocks and shrubs along the fence
    blob(f'back_rock_{i}', x, y, 0.4, 1.0, 0.8, 0.8, M['rock'])
    blob(f'back_shrub_{i}', x + 0.6, y + 0.2, 0.45, 0.8, 0.6, 0.6, M['moss'])
blocking.append(('back-rocks', 3.0, D - 0.9, 8.0, D))
lx2, ly2 = 7.6, D - 1.2                                        # small ground lantern
rbox('glantern', lx2 - 0.2, ly2 - 0.2, 0, lx2 + 0.2, ly2 + 0.2, 0.55, M['wood_dark'], r=0.04)
rbox('glantern_glow', lx2 - 0.15, ly2 - 0.22, 0.1, lx2 + 0.15, ly2 + 0.15, 0.48, M['lamp'], r=0.03)
clay.point_light('glantern_light', (lx2, ly2 - 0.5, 0.4), 40, color=(1, 0.66, 0.34), radius=0.2)

# ---------------------------------------------------------------- side walls (plaster + timber) with lanterns
for side, x0, x1 in (('l', -0.3, 0.0), ('r', COLS, COLS + 0.3)):
    rbox(f'{side}_wall', x0, -0.15, 0, x1, D + 0.2, SIDE_H, M['plaster'], r=0.04)
    rbox(f'{side}_cap', x0 - 0.06, -0.2, SIDE_H, x1 + 0.06, D + 0.25, SIDE_H + 0.18, M['wood'], r=0.05)
    for y in (-0.05, D / 2, D + 0.1):
        rbox(f'{side}_post_{y}', x0 - 0.05, y - 0.16, 0, x1 + 0.05, y + 0.16, SIDE_H + 0.5, M['wood'], r=0.05)
LAMPS = [(0.0, 3.0, 1), (COLS, 6.5, -1), (COLS, 2.5, -1)]
for i, (wx, y, sgn) in enumerate(LAMPS):
    x0, x1 = sorted((wx, wx + 0.32 * sgn))
    rbox(f'lantern_{i}', x0, y - 0.25, 1.75, x1, y + 0.25, 2.4, M['wood_dark'], r=0.05)
    g0, g1 = sorted((wx + 0.03 * sgn, wx + 0.34 * sgn))
    rbox(f'lantern_{i}_glow', g0, y - 0.19, 1.82, g1, y + 0.19, 2.33, M['lamp'], r=0.04)
    clay.point_light(f'lantern_{i}_light', (wx + 0.6 * sgn, y, 2.1), 80, color=(1, 0.66, 0.34), radius=0.4)

# ---------------------------------------------------------------- bench with towels + bucket (right)
props.bench('bench', 10.45, 5.0, rot=math.pi / 2, length=2.2)
props.basket('bench_basket', 10.45, 5.6, rot=math.pi / 2, z=0.5, size=0.75)
cyl('bucket', 10.4, 3.4, 0, 0.42, 0.28, M['wood_light'], verts=24, r_top=0.32)
props.plant('bench_plant', 10.4, 7.1, size=0.9)
blocking.append(('bench', 10.0, 2.95, COLS, 7.6))

# ---------------------------------------------------------------- front: low wall, the way back to the bath
FRONT_H, FRONT_OPEN = 0.6, (4.0, 7.0)
for side, (x0, x1) in (('l', (-0.3, FRONT_OPEN[0])), ('r', (FRONT_OPEN[1], COLS + 0.3))):
    clay.front_rail(f'front_{side}', x0, x1, FRONT_H, M['plaster'], M['wood'], M['stone'], M['moss'], y=-0.3)
    blocking.append((f'front-rail-{"left" if side == "l" else "right"}', max(x0, 0), 0, min(x1, COLS), 0.15))
for x in FRONT_OPEN:
    rbox(f'exit_post_{x}', x - 0.12, -0.42, 0, x + 0.12, -0.18, FRONT_H + 0.6, M['wood'], r=0.05)
for k in range(2):
    rbox(f'front_step_{k}', FRONT_OPEN[0] + 0.05 + k * 0.1, -0.6 + k * 0.25, -0.1, FRONT_OPEN[1] - 0.05 - k * 0.1,
         -0.3 + k * 0.25, 0.02 + k * 0.02, M['rock'], r=0.05)

# ---------------------------------------------------------------- lights + camera (sunset)
clay.sun('key', (math.radians(62), math.radians(-18), math.radians(-35)), 3.4, color=(1, 0.78, 0.6), angle=8)
clay.area_light('fill', (5.5, 0, 8), (math.radians(25), 0, 0), 12, 260, color=(1, 0.84, 0.74))
clay.area_light('rim', (5.5, D + 2, 5), (math.radians(-40), 0, 0), 12, 260, color=(1, 0.7, 0.55))
corners = [(0, D, 0), (COLS, D, 0), (COLS, 0, 0), (0, 0, 0)]
cam = clay.camera_level(scene, corners, [[0.17, 0.46], [0.83, 0.46], [0.955, 0.84], [0.045, 0.84]],
                        dict(cx=COLS / 2, cy=-22.0, cz=11.0, lens=50, shift=-0.4))

# ---------------------------------------------------------------- map JSON + meta
S = lambda p: [round(v, 4) for v in clay.to_screen(scene, cam, p)]  # noqa: E731
proj = [S(p) for p in corners]
blocked = [{'id': oid, 'rect': clay.cells_of(ROWS, COLS, x0, y0, x1, y1)} for oid, x0, y0, x1, y1 in blocking]
for oid, x0, y0, x1, y1 in list(blocking):
    if oid.startswith('front-'):
        rows = clay.cutaway_rows(scene, cam, ROWS, (x0 + x1) / 2, ((x0 + x1) / 2, 0.15, FRONT_H + 0.14))
        c0, c1 = math.floor(x0 + 0.05), math.ceil(x1 - 0.05)
        if rows and min(rows) < ROWS - 1:
            blocked.append({'id': f'{oid}-cutaway', 'rect': [c0, min(rows), c1 - c0, ROWS - min(rows)]})
water_edge = [S((PX - RX * 0.8, PY + RY * 0.8, WZ)), S((PX + RX * 0.8, PY + RY * 0.8, WZ)),
              S((PX + RX * 0.8, PY - RY * 0.8, WZ)), S((PX - RX * 0.8, PY - RY * 0.8, WZ))]
water = [{'id': 'large', 'center': S((PX, PY, WZ)), 'edge': water_edge, 'near': [6, 4]}]
footprints = [{'id': 'rock-pool-rim', 'pad': 0.012,
               'points': clay.hull([S((PX + RX * 1.2 * math.cos(a), PY + RY * 1.2 * math.sin(a), z))
                                    for a in [k / 16 * math.tau for k in range(16)] for z in (0, 0.6)])}]
stream = [clay.px(scene, cam, MOUTH), clay.px(scene, cam, (MOUTH[0] + 0.35, MOUTH[1], MOUTH[2] + 0.02)),
          clay.px(scene, cam, (IMPACT[0] - 0.2, IMPACT[1], IMPACT[2] + 0.45)), clay.px(scene, cam, IMPACT)]
openings = {
    'entry': clay.screen_box(scene, cam, [(FRONT_OPEN[0] + 0.1, -0.3, 0), (FRONT_OPEN[1] - 0.1, -0.3, 1.3)]),
    'gate': clay.screen_box(scene, cam, [(GX0, FY, 0), (GX1, FY, 3.0)]),
}
spots = [
    {'id': 'entry', 'label': '大浴場への戸', 'at': [5, 9], 'note': '石段を上がると、ガラス戸の向こうに大浴場。'},
    {'id': 'stone-bath', 'label': '岩の湯船', 'at': [6, 4], 'note': '岩で囲んだ湯船。石の湯口から湯が落ち、湯気がゆらぐ。'},
    {'id': 'pine', 'label': '松の根元', 'at': [7, 1], 'note': '竹垣の手前に枝ぶりのよい松。根元に小さな灯り。'},
    {'id': 'gate', 'label': '庭の木戸', 'at': [9, 0], 'note': '竹垣の木戸。夕焼けの山なみが見える。'},
    {'id': 'bench', 'label': '庭の腰掛け', 'at': [9, 5], 'note': '手ぬぐいのかごを置いた檜の腰掛け。'},
]
for sp in spots:
    if sp['id'] in openings:
        sp['hit'] = openings[sp['id']]
lamp_pts = [S((wx + 0.4 * sgn, y, 2.1)) + [0.05] for wx, y, sgn in LAMPS] + [S((LX, LY - 0.3, 1.3)) + [0.04],
                                                                             S((lx2, ly2, 0.3)) + [0.03]]
canopy = S((1.5, D + 0.8, 3.0))
data = {
    'schemaVersion': 1, 'id': 'outdoor', 'title': '露天風呂',
    'description': '竹垣の露天風呂。岩の湯船と石の湯口、桜と松、夕焼けの山なみ。大浴場から出入りする。',
    'cols': COLS, 'rows': ROWS, 'spawn': [5, 8], 'projection': proj, 'blocked': blocked,
    'spots': spots, 'water': water, 'footprints': footprints, 'outlet': clay.px(scene, cam, IMPACT),
    'occluders': clay.rail_occluders(scene, cam, [(-0.3, FRONT_OPEN[0]), (FRONT_OPEN[1], COLS + 0.3)], FRONT_H),
}
meta = {
    'room': 'outdoor', 'openings': openings, 'anchors': {},
    'flows': {'pool': 'large', 'stream': stream, 'wide': [12, 19], 'dir': [0.7, 1], 'distance': 160},
    'light': {'lights': lamp_pts, 'reflections': [S((7.0, 5.0, 0)) + [0.2], S((5.0, 2.5, 0)) + [0.2]]},
    'caustics': [S((PX + RX, PY, 0.3)), S((PX + RX + 1.2, PY, 0.02)), S((PX + RX + 1.2, PY - RY, 0.02)),
                 S((PX, PY - RY - 0.8, 0.02)), S((PX - RX, PY - RY - 0.4, 0.02)), S((PX, PY - RY, 0.3))],
    'ambient': {'rocks': [], 'lamps': [l[:3] for l in lamp_pts],
                'wind': {'source': canopy, 'wide': 0.3, 'fall': 0.45, 'n': 16,
                         'ink': ['#ffc4b5', '#f5a18f', '#ffe9ce', '#dc8e76'], 'scale': 1.0}},
}
print('PROJECTION', proj)
print('BLOCKED', blocked)
clay.write_outputs('outdoor', 'outdoor', scene, data, meta, BG, PREVIEW)
