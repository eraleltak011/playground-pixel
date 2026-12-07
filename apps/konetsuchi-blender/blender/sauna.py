"""サウナ (sauna) — clay diorama built entirely from code. Entered from the big bath.

Back: two cedar tiers with warm light underneath, frosted transom. Left: stone stove behind a
rounded guard rail. Right: an L-shaped two-step bench, sand timer, clock and thermometer.
Front: the door back to the bath.

Run:  blender --background --python blender/sauna.py -- [--preview]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import clay  # noqa: E402
import props  # noqa: E402
from clay import blob, cyl, rbox, torus  # noqa: E402

PREVIEW = '--preview' in sys.argv
COLS, ROWS = 14, 11
D = ROWS
WALL_H = 5.0
BG = '#d8735a'
BY0, BY1 = D, D + 0.3

scene = clay.reset_scene()
clay.setup_render(scene, samples=16 if PREVIEW else 96)
if PREVIEW:
    scene.render.resolution_percentage = 50
M = clay.palette()
P = props.mats()
C = lambda name, h, **kw: clay.clay(name, clay.hexrgb(h), **kw)  # noqa: E731
M.update({
    'cedar': clay.wood('s_cedar', '#d99a5c', '#b5733e', rough=(0.35, 0.55), coat=0.15),
    'cedar_b': clay.wood('s_cedar_b', '#cc8b4e', '#a8683a', rough=(0.35, 0.55), coat=0.15),
    'cedar_d': clay.wood('s_cedar_d', '#a8683a', '#7e4a28', rough=(0.35, 0.55), coat=0.2),
    'iron': C('iron', '#4a4440', rough=0.45, metallic=0.6, bump=0.5, scale=8),
    'sauna_stone': C('sauna_stone', '#8a8580', rough=0.7, bump=0.9, scale=5),
    'ember': clay.clay('ember', clay.hexrgb('#ffb060'), emit=clay.hexrgb('#ff6a20'), emit_strength=4.0),
    'strip': clay.clay('strip', clay.hexrgb('#ffc477'), emit=clay.hexrgb('#ff9b3d'), emit_strength=5.0),
    'frost': clay.clay('frost', clay.hexrgb('#f3e6d2'), emit=clay.hexrgb('#ffd9a6'), emit_strength=0.8, bump=0.8, scale=10),
    'sand': C('sand', '#e8c88a', rough=0.8, bump=0.6, scale=30),
    'glass_s': C('sand_glass', '#e6eef0', rough=0.05, coat=1.0, bump=0.0),
})
blocking = []

# ---------------------------------------------------------------- floor: wide cedar duckboards
rbox('floor_base', -0.1, -0.1, -0.25, COLS + 0.1, D + 0.05, 0.0, M['cedar_d'], r=0.03)
for j in range(int(D / 0.6) + 1):
    y0 = j * 0.6
    if y0 >= D - 0.05:
        break
    rbox(f'board_{j}', 0.02, y0 + 0.03, 0, COLS - 0.02, min(y0 + 0.6, D) - 0.03, 0.07 + clay.RNG.uniform(0, 0.01),
         M['cedar'] if j % 2 else M['cedar_b'], r=0.03, wobble=0.004)


# ---------------------------------------------------------------- walls: vertical cedar boards, frosted transom
def boards_y(name, x_face, y0, y1, z1, sgn):
    n = int((y1 - y0) / 0.42)
    for i in range(n):
        a = y0 + i * (y1 - y0) / n
        rbox(f'{name}_{i}', min(x_face, x_face + 0.08 * sgn), a + 0.015, 0, max(x_face, x_face + 0.08 * sgn),
             a + (y1 - y0) / n - 0.015, z1, M['cedar'] if i % 2 else M['cedar_b'], r=0.02, wobble=0.003)


rbox('left_wall', -0.3, -0.15, 0, 0.0, BY1, WALL_H, M['cedar_d'], r=0.04)
rbox('right_wall', COLS, -0.15, 0, COLS + 0.3, BY1, WALL_H, M['cedar_d'], r=0.04)
boards_y('lboard', 0.0, -0.1, BY0, WALL_H, 1)
boards_y('rboard', COLS, -0.1, BY0, WALL_H, -1)
rbox('back_wall', -0.3, BY0, 0, COLS + 0.3, BY1, WALL_H, M['cedar_d'], r=0.04)
n = int(COLS / 0.42)
for i in range(n):
    a = i * COLS / n
    rbox(f'bboard_{i}', a + 0.015, BY0 - 0.08, 0, a + COLS / n - 0.015, BY0, 3.6, M['cedar'] if i % 2 else M['cedar_b'],
         r=0.02, wobble=0.003)
for k in range(5):                                            # frosted transom panes
    x0 = 0.4 + k * (COLS - 0.8) / 5
    rbox(f'transom_{k}', x0 + 0.1, BY0 - 0.04, 3.75, x0 + (COLS - 0.8) / 5 - 0.1, BY0, 4.55, M['frost'], r=0.02)
for z, t in ((3.6, 0.15), (4.6, 0.2)):
    rbox(f'beam_{z}', -0.3, BY0 - 0.14, z, COLS + 0.3, BY0, z + t, M['cedar_d'], r=0.05)
for side, xi in (('l', 0.0), ('r', COLS)):
    for y in (-0.05, BY0 - 0.1):
        rbox(f'post_{side}_{y:.1f}', xi - 0.16, y - 0.16, 0, xi + 0.16, y + 0.16, WALL_H, M['cedar_d'], r=0.06)
    rbox(f'side_beam_{side}', xi - 0.14, -0.15, WALL_H - 0.3, xi + 0.14, BY1, WALL_H, M['cedar_d'], r=0.05)

# ---------------------------------------------------------------- rear tiers with glowing strips underneath
TIERS = [(8.15, 0.75), (9.55, 1.55)]                         # front y, seat height
for k, (fy, h) in enumerate(TIERS):
    for i in range(4):                                      # seat slats
        rbox(f'tier{k}_slat_{i}', 0.25, fy + i * 0.33 + 0.02, h - 0.1, COLS - 0.25, fy + i * 0.33 + 0.3, h,
             M['cedar'] if i % 2 else M['cedar_b'], r=0.03, wobble=0.004)
    rbox(f'tier{k}_apron', 0.25, fy, h - 0.32, COLS - 0.25, fy + 0.08, h - 0.1, M['cedar_d'], r=0.02)
    rbox(f'tier{k}_strip', 0.4, fy + 0.1, h - 0.36, COLS - 0.4, fy + 0.16, h - 0.32, M['strip'], r=0.01)
    for x in (0.6, 3.9, 7.0, 10.1, 13.4):
        rbox(f'tier{k}_leg_{x}', x - 0.09, fy + 0.15, 0, x + 0.09, fy + 0.3, h - 0.32, M['cedar_d'], r=0.03)
    clay.point_light(f'tier{k}_glow', (COLS / 2, fy + 0.4, h - 0.6), 140, color=(1, 0.6, 0.28), radius=3.0)
rbox('tier_riser', 0.25, 9.5, 0, COLS - 0.25, 9.6, 0.75, M['cedar_d'], r=0.02)
for x in (2.6, 11.3):                                       # folded towels on the top tier
    for t in range(2):
        rbox(f'towel_{x}_{t}', x - 0.5, 10.0, 1.55 + t * 0.14, x + 0.5, 10.6, 1.67 + t * 0.14, P['terry'], r=0.06)
blocking.append(('rear-tiers', 0.0, 8.1, COLS, BY0))

# ---------------------------------------------------------------- stove + guard rail (left)
SX, SY = 1.35, 4.1
rbox('stove_base', SX - 0.9, SY - 0.9, 0, SX + 0.9, SY + 0.9, 0.2, M['sauna_stone'], r=0.06)
rbox('stove_body', SX - 0.7, SY - 0.7, 0.2, SX + 0.7, SY + 0.7, 1.5, M['iron'], r=0.08)
for i in range(4):                                          # glowing vents on the front
    x = SX - 0.42 + i * 0.28
    rbox(f'vent_{i}', x - 0.06, SY - 0.72, 0.55, x + 0.06, SY - 0.68, 0.95, M['ember'], r=0.02)
rbox('stove_cage', SX - 0.75, SY - 0.75, 1.45, SX + 0.75, SY + 0.75, 1.55, M['iron'], r=0.03)
for i in range(26):                                         # sauna stones heaped on top
    a, rr = i * 2.39, 0.15 + (i % 6) * 0.1
    blob(f'stone_{i}', SX + rr * math.cos(a), SY + rr * math.sin(a), 1.65 + (0.55 - rr) * 0.6, 0.3, 0.27, 0.22,
         M['sauna_stone'], rot=(0, 0, a))
clay.point_light('stove_glow', (SX + 0.2, SY - 1.2, 0.8), 80, color=(1, 0.45, 0.15), radius=0.4)
# rounded guard rail
GX0, GX1, GY0, GY1 = 0.2, 2.75, 2.75, 5.45
for (x, y) in ((GX1, GY0), (GX1, GY1), (GX0 + 0.15, GY0), (GX1, (GY0 + GY1) / 2)):
    cyl(f'guard_post_{x:.1f}_{y:.1f}', x, y, 0, 1.15, 0.07, M['cedar_d'])
for z in (0.5, 1.12):
    rbox(f'guard_front_{z}', GX0 + 0.1, GY0 - 0.06, z - 0.05, GX1 + 0.06, GY0 + 0.06, z + 0.05, M['cedar'], r=0.04)
    rbox(f'guard_side_{z}', GX1 - 0.06, GY0, z - 0.05, GX1 + 0.06, GY1, z + 0.05, M['cedar'], r=0.04)
blocking.append(('stove', 0.0, GY0 - 0.1, GX1 + 0.1, GY1 + 0.1))
cyl('ladle_bucket', 3.3, 5.0, 0, 0.32, 0.22, M['cedar'], verts=20, r_top=0.25)
rbox('ladle', 3.25, 4.75, 0.3, 3.35, 5.35, 0.36, M['cedar_d'], r=0.02).rotation_euler = (0.3, 0, 0)
blocking.append(('bucket', 3.0, 4.7, 3.6, 5.3))

# ---------------------------------------------------------------- L-shaped bench (right)
for k, (x0, h) in enumerate(((11.2, 0.6), (12.5, 1.2))):
    for i in range(3):
        rbox(f'side{k}_slat_{i}', x0 + i * 0.42 + 0.02, 0.9, h - 0.1, x0 + i * 0.42 + 0.38, 6.2, h,
             M['cedar'] if i % 2 else M['cedar_b'], r=0.03, wobble=0.004)
    rbox(f'side{k}_apron', x0, 0.9, h - 0.3, x0 + 0.08, 6.2, h - 0.1, M['cedar_d'], r=0.02)
    rbox(f'side{k}_strip', x0 + 0.1, 0.95, h - 0.34, x0 + 0.16, 6.15, h - 0.3, M['strip'], r=0.01)
    for y in (1.1, 3.5, 6.0):
        rbox(f'side{k}_leg_{y}', x0 + 0.1, y - 0.09, 0, x0 + 0.25, y + 0.09, h - 0.3, M['cedar_d'], r=0.03)
rbox('side_end', 11.2, 6.2, 0, COLS, 6.3, 1.25, M['cedar_d'], r=0.03)
blocking.append(('side-bench', 11.1, 0.8, COLS, 6.4))

# ---------------------------------------------------------------- timer, clock, thermometer (right wall, above the walkway)
TX, TY = COLS - 0.1, 7.3
rbox('timer_board', TX - 0.08, TY - 0.35, 2.3, TX, TY + 0.35, 3.3, M['cedar_d'], r=0.03)
for z in (2.45, 3.15):
    cyl(f'timer_cap_{z}', TX - 0.3, TY, z - 0.04, z + 0.04, 0.17, M['cedar_d'])
for z0, z1, r0, r1 in ((2.5, 2.8, 0.13, 0.03), (2.8, 3.1, 0.03, 0.13)):
    cyl(f'timer_glass_{z0}', TX - 0.3, TY, z0, z1, r0, M['glass_s'], r_top=r1)
cyl('timer_sand', TX - 0.3, TY, 2.5, 2.62, 0.1, M['sand'], r_top=0.05)
cl = cyl('clock', TX - 0.04, TY + 1.3, -0.04, 0.04, 0.42, M['white'], rot=(0, math.pi / 2, 0))
cl.location = (TX - 0.04, TY + 1.3, 3.0)
torus('clock_rim', TX - 0.06, TY + 1.3, 3.0, 0.42, 0.05, M['cedar_d'], rot=(0, math.pi / 2, 0))
for i, a in enumerate((0.0, 2.1)):
    hand = rbox(f'clock_hand_{i}', TX - 0.1, TY + 1.29, 3.0, TX - 0.09, TY + 1.31, 3.0 + 0.3 - i * 0.08, M['iron'], r=0.005)
    hand.rotation_euler = (a, 0, 0)
cyl('thermo', TX - 0.04, TY - 1.2, -0.03, 0.03, 0.3, M['white'], rot=(0, math.pi / 2, 0)).location = (TX - 0.04, TY - 1.2, 3.0)
rbox('thermo_needle', TX - 0.09, TY - 1.21, 3.0, TX - 0.08, TY - 1.19, 3.24, M['vermilion'], r=0.004).rotation_euler = (-0.6, 0, 0)

# lanterns on the side walls
LAMPS = [(0.0, 7.0, 1), (COLS, 4.0, -1)]
for i, (wx, y, sgn) in enumerate(LAMPS):
    x0, x1 = sorted((wx, wx + 0.32 * sgn))
    rbox(f'lantern_{i}', x0, y - 0.25, 2.9, x1, y + 0.25, 3.55, M['cedar_d'], r=0.05)
    g0, g1 = sorted((wx + 0.03 * sgn, wx + 0.34 * sgn))
    rbox(f'lantern_{i}_glow', g0, y - 0.19, 2.97, g1, y + 0.19, 3.48, M['lamp'], r=0.04)
    clay.point_light(f'lantern_{i}_light', (wx + 0.6 * sgn, y, 3.2), 90, color=(1, 0.62, 0.3), radius=0.45)

# ---------------------------------------------------------------- roof + front
clay.kawara_back('roof_back', -0.6, COLS + 0.6, BY0 + 0.15, WALL_H + 0.15, M['roof'])
clay.kawara_side('roof_l', -0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], -0.25)
clay.kawara_side('roof_r', COLS + 0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], 0.25)
FRONT_H, FRONT_OPEN = 0.6, (6.0, 9.0)
for side, (x0, x1) in (('l', (-0.3, FRONT_OPEN[0])), ('r', (FRONT_OPEN[1], COLS + 0.3))):
    clay.front_rail(f'front_{side}', x0, x1, FRONT_H, M['plaster'], M['cedar_d'], M['stone'], None, y=-0.3)
    blocking.append((f'front-rail-{"left" if side == "l" else "right"}', max(x0, 0), 0, min(x1, COLS), 0.15))
for x in FRONT_OPEN:
    rbox(f'exit_post_{x}', x - 0.12, -0.42, 0, x + 0.12, -0.18, FRONT_H + 0.6, M['cedar_d'], r=0.05)
rbox('front_step', FRONT_OPEN[0] + 0.05, -0.6, -0.1, FRONT_OPEN[1] - 0.05, 0.0, 0.04, M['cedar'], r=0.04)
props.mat('exit_mat', 7.5, 0.6, w=2.4, d=0.8)

# ---------------------------------------------------------------- lights + camera (dim and warm)
clay.sun('key', (math.radians(50), math.radians(-12), math.radians(-25)), 2.4, color=(1, 0.82, 0.62), angle=8)
clay.area_light('fill', (7, 0, 8), (math.radians(25), 0, 0), 14, 320, color=(1, 0.75, 0.52))
clay.point_light('room_warm', (7, 5, 3.6), 380, color=(1, 0.62, 0.32), radius=2.5)
corners = [(0, D, 0), (COLS, D, 0), (COLS, 0, 0), (0, 0, 0)]
cam = clay.camera_level(scene, corners, [[0.2, 0.47], [0.8, 0.47], [0.95, 0.83], [0.05, 0.83]],
                        dict(cx=COLS / 2, cy=-24.0, cz=12.0, lens=55, shift=-0.4))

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
openings = {'entry': clay.screen_box(scene, cam, [(FRONT_OPEN[0] + 0.1, -0.3, 0), (FRONT_OPEN[1] - 0.1, -0.3, 1.3)])}
src = clay.source_map('sauna') if os.path.exists(os.path.join(clay.DEMO, 'blender', 'source-maps', 'sauna.json')) else None
spots = [
    {'id': 'entry', 'label': 'サウナ入口', 'at': [7, 10], 'note': '大浴場へ戻る。水風呂はすぐそこ。'},
    {'id': 'stove', 'label': '石のストーブ', 'at': [3, 8], 'note': '鉄の箱に焼け石を積んだストーブ。前の小窓が赤く光る。'},
    {'id': 'rear-bench', 'label': '奥の二段ベンチ', 'at': [7, 3], 'note': '杉の二段ベンチ。座面の下から橙色の灯り。'},
    {'id': 'timer', 'label': '砂時計と温度計', 'at': [10, 4], 'note': '壁に砂時計、時計、温度計。針は九十度近く。'},
    {'id': 'side-bench', 'label': '右の腰掛け', 'at': [10, 8], 'note': 'L字の二段腰掛け。下の段は足をかけやすい高さ。'},
]
for sp in spots:
    if sp['id'] in openings:
        sp['hit'] = openings[sp['id']]
vents = [S((SX - 0.55, SY - 0.72, 1.0)), S((SX + 0.55, SY - 0.72, 1.0)), S((SX + 0.55, SY - 0.72, 0.5)), S((SX - 0.55, SY - 0.72, 0.5))]
stone_top = clay.screen_box(scene, cam, [(SX - 0.6, SY, 1.7), (SX + 0.6, SY, 2.1)])
lamp_pts = [S((wx + 0.4 * sgn, y, 3.2)) + [0.06] for wx, y, sgn in LAMPS] + [S((SX, SY - 0.8, 0.8)) + [0.07]]
data = {
    'schemaVersion': 1, 'id': 'sauna', 'title': 'サウナ',
    'description': '杉の二段ベンチと石のストーブ。砂時計と温度計。大浴場から入る。',
    'cols': COLS, 'rows': ROWS, 'spawn': [7, 9], 'projection': proj, 'blocked': blocked,
    'spots': spots, 'water': [], 'steam': [stone_top + [1.6]],
    'occluders': clay.rail_occluders(scene, cam, [(-0.3, FRONT_OPEN[0]), (FRONT_OPEN[1], COLS + 0.3)], FRONT_H),
}
meta = {
    'room': 'sauna', 'openings': openings, 'anchors': {},
    'light': {'lights': lamp_pts, 'reflections': [S((5.0, 5.0, 0)) + [0.25], S((9.5, 4.0, 0)) + [0.22]]},
    'embers': vents,
}
print('PROJECTION', proj)
print('BLOCKED', blocked)
clay.write_outputs('sauna', 'sauna', scene, data, meta, BG, PREVIEW)
