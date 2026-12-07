"""縁側廊下 (hallway) — clay diorama built entirely from code.

Run:  blender --background --python blender/hallway.py -- [--preview]
Back wall, left to right: 露天 / 男湯 / (絵はがき棚) / 女湯 / 休憩 / 中庭へ抜ける開口.
Side openings: サウナ (left), 売店 (right). Front: a narrow opening back to 番台.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import clay  # noqa: E402
import props  # noqa: E402
from clay import blob, cyl, rbox  # noqa: E402

PREVIEW = '--preview' in sys.argv
COLS, ROWS = 20, 8
WALL_H, DOOR_H = 6.2, 4.2
NOREN_TOP, NOREN_LEN = DOOR_H - 0.1, 1.55
BG = '#d8735a'
RD = 1.3                        # world depth of one map row (cells needn't be square)
D = ROWS * RD                    # floor depth
BY0, BY1 = D, D + 0.3            # back wall
DEPTH = 2.4                      # how far we can see into each room behind a noren

scene = clay.reset_scene()
clay.setup_render(scene, samples=16 if PREVIEW else 96)
if PREVIEW:
    scene.render.resolution_percentage = 50
M = clay.palette()
blocking = []

# id, x0, x1, cloth, label, interior
DOORS = [
    ('outdoor-door', 1.1, 3.9, 'charcoal', '露天', 'rock'),
    ('changing-door', 5.6, 8.4, 'indigo', '男', 'changing'),
    ('bath-door', 10.6, 13.4, 'vermilion', '女', 'changing'),
    ('lounge-door', 15.3, 17.9, 'moss_cloth', '休憩', 'lounge'),
]
GARDEN = ('courtyard-door', 18.5, COLS)
LEFT_OPEN = (3 * RD, 5 * RD)    # sauna passage (rows 3-4)
RIGHT_OPEN = (2 * RD, 4 * RD)   # shop passage (rows 4-5)
FRONT_OPEN = (8.0, 12.0)  # back to the 番台 (4 cells)

# ---------------------------------------------------------------- floor: engawa planks run along the hall
rbox('floor_base', -0.1, -0.1, -0.25, COLS + 0.1, D + 0.05, 0.0, M['wood_dark'], r=0.03)
strip = 0.5
for j in range(int(D / strip)):
    y0 = j * strip
    x = -clay.RNG.uniform(0, 2.5)
    k = 0
    while x < COLS:
        length = clay.RNG.uniform(2.6, 5.4)
        x0, x1 = max(x, 0), min(x + length, COLS)
        if x1 - x0 > 0.2:
            mat = M['plank'] if (j + k) % 2 == 0 else M['plank_b']
            rbox(f'plank_{j}_{k}', x0 + 0.02, y0 + 0.02, 0, x1 - 0.02, y0 + strip - 0.02,
                 0.07 + clay.RNG.uniform(0, 0.012), mat, r=0.03, wobble=0.004)
        x += length
        k += 1


# ---------------------------------------------------------------- walls
def wall_x(name, y0, y1, x0, x1, gaps):
    """Wall running along x (from x0 to x1) with door gaps [(a, b, top)]."""
    cur = x0
    for i, (a, b, top) in enumerate(sorted(gaps)):
        if a > cur:
            rbox(f'{name}_{i}', cur, y0, 0, a, y1, WALL_H, M['plaster'], r=0.04)
        rbox(f'{name}_head_{i}', a, y0, top, b, y1, WALL_H, M['plaster'], r=0.04)
        cur = b
    if cur < x1:
        rbox(f'{name}_end', cur, y0, 0, x1, y1, WALL_H, M['plaster'], r=0.04)


def wall_y(name, x0, x1, y0, y1, gap):
    a, b = gap
    rbox(f'{name}_a', x0, y0, 0, x1, a, WALL_H, M['plaster'], r=0.04)
    rbox(f'{name}_b', x0, b, 0, x1, y1, WALL_H, M['plaster'], r=0.04)
    rbox(f'{name}_head', x0, a, DOOR_H, x1, b, WALL_H, M['plaster'], r=0.04)


gaps = [(x0, x1, DOOR_H) for _, x0, x1, *_ in DOORS] + [(GARDEN[1], GARDEN[2] + 0.3, DOOR_H)]
wall_x('back', BY0, BY1, -0.3, COLS + 0.3, gaps)
wall_y('left', -0.3, 0.0, -0.15, BY1, LEFT_OPEN)
wall_y('right', COLS, COLS + 0.3, -0.15, BY1, RIGHT_OPEN)

# timber: posts at every opening edge, beams at door head / top / sill / mid
post_xs = sorted({-0.15, COLS + 0.15} | {x for _, a, b, *_ in DOORS for x in (a - 0.14, b + 0.14)} | {GARDEN[1] - 0.14})
for x in post_xs:
    rbox(f'post_{x:.2f}', x - 0.17, BY0 - 0.1, 0, x + 0.17, BY0 + 0.05, WALL_H, M['wood'], r=0.06, wobble=0.005)
for z, t in ((DOOR_H, 0.22), (WALL_H - 0.16, 0.26), (0.0, 0.16)):
    rbox(f'beam_{z}', -0.3, BY0 - 0.12, z, COLS + 0.3, BY0 + 0.03, z + t, M['wood'], r=0.06, wobble=0.005)
for side, xi, sgn, gap in (('l', 0.0, 1, LEFT_OPEN), ('r', COLS, -1, RIGHT_OPEN)):
    lo, hi = min(xi, xi + 0.12 * sgn), max(xi, xi + 0.12 * sgn)
    for y in (-0.05, gap[0] - 0.14, gap[1] + 0.14, BY0 - 0.1):
        rbox(f'side_post_{side}_{y:.2f}', lo - 0.02, y - 0.16, 0, hi + 0.02, y + 0.16, WALL_H, M['wood'], r=0.06)
    for z, t in ((WALL_H - 0.16, 0.26), (DOOR_H, 0.2)):
        rbox(f'side_beam_{side}_{z}', lo, -0.15, z, hi, BY1, z + t, M['wood'], r=0.05)
    for (a, b) in ((-0.15, gap[0]), (gap[1], BY1)):
        rbox(f'side_sill_{side}_{a:.1f}', lo, a, 0, hi, b, 0.16, M['wood'], r=0.04)

# glowing lattice transoms above each doorway
for did, x0, x1, *_ in DOORS:
    z0, z1 = DOOR_H + 0.35, WALL_H - 0.35
    rbox(f'{did}_transom_glow', x0 + 0.1, BY0 - 0.06, z0, x1 - 0.1, BY0 - 0.02, z1, M['paper_glow'], r=0.02)
    n = int((x1 - x0) / 0.24)
    for i in range(1, n):
        x = x0 + i * (x1 - x0) / n
        rbox(f'{did}_slat_{i}', x - 0.035, BY0 - 0.12, z0, x + 0.035, BY0 - 0.05, z1, M['wood_dark'], r=0.015)
    for z in (z0, z1):
        rbox(f'{did}_transom_rail_{z:.2f}', x0, BY0 - 0.13, z - 0.05, x1, BY0 - 0.04, z + 0.05, M['wood_dark'], r=0.02)

# ---------------------------------------------------------------- noren
for did, x0, x1, cloth, label, _ in DOORS:
    clay.noren(did, x0 + 0.05, x1 - 0.05, BY0 - 0.25, NOREN_TOP, NOREN_LEN, M[cloth], M['wood_light'], M['paper'],
               label=label, label_mat=M['white'], panels=3)


# ---------------------------------------------------------------- glimpses into the rooms behind
def room_box(prefix, x0, x1, floor_mat, wall_mat=None, light=220):
    wall_mat = wall_mat or M['plaster']
    rbox(f'{prefix}_floor', x0 - 0.2, BY1, -0.05, x1 + 0.2, BY1 + DEPTH, 0.08, floor_mat, r=0.03)
    rbox(f'{prefix}_back', x0 - 0.4, BY1 + DEPTH, 0, x1 + 0.4, BY1 + DEPTH + 0.2, DOOR_H + 0.5, wall_mat, r=0.03)
    rbox(f'{prefix}_l', x0 - 0.4, BY1, 0, x0 - 0.2, BY1 + DEPTH, DOOR_H + 0.5, wall_mat, r=0.03)
    rbox(f'{prefix}_r', x1 + 0.2, BY1, 0, x1 + 0.4, BY1 + DEPTH, DOOR_H + 0.5, wall_mat, r=0.03)
    clay.point_light(f'{prefix}_light', ((x0 + x1) / 2, BY1 + DEPTH * 0.5, DOOR_H - 0.4), light,
                     color=(1, 0.76, 0.48), radius=0.5)


def interior(kind, prefix, x0, x1):
    cx, by = (x0 + x1) / 2, BY1 + DEPTH
    if kind == 'rock':
        room_box(prefix, x0, x1, M['stone'], M['wood_light'])
        for i in range(int((x1 - x0) / 0.22)):  # bamboo fence
            x = x0 - 0.1 + i * 0.22
            cyl(f'{prefix}_bamboo_{i}', x, by - 0.12, 0, 2.6, 0.08, M['green'], verts=12)
        cyl(f'{prefix}_water', cx, BY1 + 1.3, 0.05, 0.32, 1.05, M['water'])
        for i in range(14):
            a = i / 14 * math.tau
            blob(f'{prefix}_rock_{i}', cx + 1.15 * math.cos(a), BY1 + 1.3 + 0.75 * math.sin(a), 0.25,
                 0.5, 0.42, 0.42, M['stone'], rot=(0, 0, a))
        clay.point_light(f'{prefix}_steam', (cx, BY1 + 1.3, 1.0), 40, color=(0.9, 1, 1), radius=0.8)
    elif kind == 'changing':
        room_box(prefix, x0, x1, M['wood_light'])
        rbox(f'{prefix}_shelf', x0 + 0.1, by - 0.55, 0, x1 - 0.1, by - 0.05, 1.9, M['wood'], r=0.04)
        for lv, z in enumerate((0.5, 1.15)):
            rbox(f'{prefix}_board_{lv}', x0 + 0.1, by - 0.6, z - 0.05, x1 - 0.1, by - 0.05, z, M['wood_dark'], r=0.02)
            for i in range(3):
                x = x0 + 0.55 + i * (x1 - x0 - 1.1) / 2
                blob(f'{prefix}_basket_{lv}_{i}', x, by - 0.4, z + 0.17, 0.62, 0.42, 0.34, M['rattan'])
        cyl(f'{prefix}_bucket', x1 - 0.55, BY1 + 0.9, 0.08, 0.5, 0.26, M['wood_light'], r_top=0.3)
        rbox(f'{prefix}_bench', x0 + 0.3, BY1 + 0.6, 0.4, x0 + 1.3, BY1 + 1.1, 0.52, M['wood_light'], r=0.04)
        for x in (x0 + 0.4, x0 + 1.2):
            rbox(f'{prefix}_bench_leg_{x:.1f}', x - 0.05, BY1 + 0.65, 0, x + 0.05, BY1 + 1.05, 0.42, M['wood'], r=0.02)
    elif kind == 'lounge':
        room_box(prefix, x0, x1, M['tatami'])
        rbox(f'{prefix}_counter', x0 + 0.1, by - 0.6, 0, x1 - 0.1, by - 0.05, 1.1, M['wood'], r=0.05)
        for i in range(4):
            cyl(f'{prefix}_bottle_{i}', x0 + 0.5 + i * 0.45, by - 0.32, 1.1, 1.5, 0.09, M['white'], r_top=0.05)
        for i, x in enumerate((cx - 0.55, cx + 0.55)):
            cyl(f'{prefix}_stool_{i}', x, BY1 + 1.0, 0.05, 0.62, 0.08, M['wood'])
            cyl(f'{prefix}_stool_top_{i}', x, BY1 + 1.0, 0.6, 0.72, 0.3, M['wood_light'])


# behind each noren: a real door, not a shallow box ending in a wall
for did, x0, x1, _, _, kind in DOORS:
    rbox(f'{did}_sill', x0, BY0 - 0.02, 0, x1, BY1 + 0.02, 0.1, M['wood_dark'], r=0.03)
    if kind == 'rock':        # 露天: door slid open, the outdoor bath and bamboo beyond
        interior('rock', did, x0, x1)
        clay.lattice_door(f'{did}_door', x0, x1, BY0 + 0.05, DOOR_H, M['wood'], M['paper_glow'], open_frac=0.9, bars=5)
    elif kind == 'lounge':    # 休憩: glowing shoji
        clay.lattice_door(f'{did}_door', x0, x1, BY0 + 0.05, DOOR_H, M['wood_light'], M['paper_glow'], bars=4)
    else:                     # 男湯 / 女湯: closed koshi-do, warm light through the paper
        clay.lattice_door(f'{did}_door', x0, x1, BY0 + 0.05, DOOR_H, M['wood'], M['paper_glow'], bars=7)

# garden beyond the open end of the hall
gx0, gx1 = GARDEN[1], GARDEN[2] + 0.3
rbox('garden_ground', gx0 - 0.2, BY1, -0.1, gx1, BY1 + 3.5, 0.06, M['moss'], r=0.04)
rbox('garden_sky', gx0 - 0.2, BY1 + 3.5, 0, gx1, BY1 + 3.6, DOOR_H + 0.6, M['garden_glow'], r=0.02)
for i, (x, y) in enumerate(((18.9, BY1 + 0.5), (19.3, BY1 + 1.1), (19.0, BY1 + 1.7), (19.4, BY1 + 2.4))):
    blob(f'garden_step_{i}', x, y, 0.08, 0.55, 0.4, 0.12, M['stone'])
lx, ly = 19.2, BY1 + 2.0  # stone lantern
cyl('lantern_base', lx, ly, 0.05, 0.25, 0.32, M['stone'], verts=8)
cyl('lantern_pole', lx, ly, 0.25, 0.9, 0.1, M['stone'], verts=8)
rbox('lantern_box', lx - 0.25, ly - 0.25, 0.9, lx + 0.25, ly + 0.25, 1.35, M['stone'], r=0.05)
rbox('lantern_fire', lx - 0.15, ly - 0.27, 0.98, lx + 0.15, ly + 0.2, 1.27, M['lamp'], r=0.03)
cyl('lantern_roof', lx, ly, 1.35, 1.6, 0.48, M['stone'], verts=8, r_top=0.08)
cyl('maple_trunk', 19.6, BY1 + 3.3, 0, 2.4, 0.09, M['wood_dark'], verts=10)
for i in range(26):
    a = i * 2.39
    rr = 0.3 + (i % 5) * 0.14
    blob(f'maple_{i}', 19.4 + 0.7 * rr * math.cos(a), BY1 + 3.0 + 0.35 * math.sin(a), 2.3 + 0.5 * math.sin(a * 1.3),
         0.55, 0.45, 0.4, M['maple'] if i % 3 else M['maple_b'])
for i in range(4):
    blob(f'shrub_{i}', 18.8 + i * 0.35, BY1 + 2.6 + 0.2 * math.sin(i), 0.25, 0.6, 0.5, 0.45, M['moss'])
clay.point_light('garden_sun', (19.5, BY1 + 2.0, 3.2), 180, color=(1, 0.88, 0.62), radius=1.0)

# side passages: warm wood corridors turning out of view
for side, xa, xb, (a, b) in (('sauna', -1.1, 0.0, LEFT_OPEN), ('shop', COLS, COLS + 1.1, RIGHT_OPEN)):
    rbox(f'{side}_floor', xa, a - 0.2, -0.05, xb, b + 0.2, 0.07, M['plank'], r=0.03)
    rbox(f'{side}_wall_back', xa, b + 0.1, 0, xb, b + 0.3, DOOR_H + 0.5, M['plaster'], r=0.03)
    end = xa if side == 'sauna' else xb
    rbox(f'{side}_wall_end', end - 0.1, a - 0.2, 0, end + 0.1, b + 0.3, DOOR_H + 0.5,
         M['wood'] if side == 'sauna' else M['plaster'], r=0.03)
    clay.point_light(f'{side}_light', ((xa + xb) / 2, (a + b) / 2, DOOR_H - 0.5), 120, color=(1, 0.74, 0.45))
for i in range(6):  # sauna: horizontal cedar boards at the far end
    rbox(f'sauna_board_{i}', -1.05, LEFT_OPEN[0] - 0.1, 0.3 + i * 0.45, -0.95, LEFT_OPEN[1] + 0.2, 0.68 + i * 0.45,
         M['wood_light'], r=0.03)
for i in range(3):  # shop: milk bottles on a little shelf
    cyl(f'shop_milk_{i}', COLS + 0.85, RIGHT_OPEN[0] + 0.6 + i * 0.35, 1.0, 1.45, 0.1, M['white'], r_top=0.06)
rbox('shop_shelf', COLS + 0.7, RIGHT_OPEN[0] + 0.2, 0.9, COLS + 1.0, RIGHT_OPEN[1], 1.0, M['wood'], r=0.03)

# ---------------------------------------------------------------- lanterns, postcards, flowers
for i, x in enumerate((0.55, 4.75, 9.5, 14.35)):
    clay.lantern(f'lantern_{i}', x, BY0 - 0.02, 3.4 if x != 9.5 else 3.5, M['wood_dark'], M['lamp'])

PC = (8.95, 10.05)  # postcard shelf hung between 男湯 and 女湯
rbox('pc_back', PC[0], BY0 - 0.12, 0.95, PC[1], BY0 - 0.02, 2.25, M['wood'], r=0.04)
for k, z in enumerate((1.0, 1.42, 1.84)):
    rbox(f'pc_board_{k}', PC[0], BY0 - 0.32, z, PC[1], BY0 - 0.08, z + 0.06, M['wood'], r=0.02)
    for c in range(2):
        card = rbox(f'pc_card_{k}_{c}', PC[0] + 0.1 + c * 0.47, BY0 - 0.2, z + 0.06, PC[0] + 0.5 + c * 0.47,
                    BY0 - 0.15, z + 0.38, M['card_a'] if (k + c) % 2 else M['card_b'], r=0.02)
        card.rotation_euler = (-0.15, 0, 0)
        blob(f'pc_mark_{k}_{c}', PC[0] + 0.3 + c * 0.47, BY0 - 0.23, z + 0.24, 0.14, 0.03, 0.12,
             M['maple'] if (k + c) % 2 else M['green'])

# props from the reference sheet (also exported as webp by props_sheet.py)
props.plant('plant', 0.55, D - 0.5, size=1.05)
blocking.append(('plant', 0.05, D - 1.0, 1.0, D))
for did, x0, x1, *_ in DOORS[1:3]:            # goza mats in front of 男湯 / 女湯
    props.mat(f'mat_{did}', (x0 + x1) / 2, D - 0.55, w=x1 - x0 - 0.3, d=0.62)
props.bench('bench', 14.35, D - 0.38, length=1.45)
props.basket('bench_basket', 14.05, D - 0.4, z=0.5, size=0.72)
blocking.append(('bench', 13.6, D - 0.65, 15.1, D))
props.vending('vending', COLS - 0.42, 6.6 * RD / 1.3, rot=-math.pi / 2)   # right wall, rows 2-3
blocking.append(('vending', COLS - 0.75, 6.1 * RD / 1.3, COLS, 7.1 * RD / 1.3))

# ---------------------------------------------------------------- roof
clay.kawara_back('roof_back', -0.6, COLS + 0.6, BY0 + 0.15, WALL_H + 0.15, M['roof'])
clay.kawara_side('roof_l', -0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], -0.25)
clay.kawara_side('roof_r', COLS + 0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], 0.25)

# ---------------------------------------------------------------- front: rails either side of a 4-cell opening
FRONT_H = 0.6
for side, (x0, x1) in (('l', (-0.3, FRONT_OPEN[0])), ('r', (FRONT_OPEN[1], COLS + 0.3))):
    clay.front_rail(f'front_{side}', x0, x1, FRONT_H, M['plaster'], M['wood'], M['stone'], M['moss'], y=-0.3)
    blocking.append((f'front-rail-{"left" if side == "l" else "right"}', max(x0, 0), 0, min(x1, COLS), 0.15))
rbox('front_step', FRONT_OPEN[0] + 0.1, -0.55, -0.1, FRONT_OPEN[1] - 0.1, 0.0, 0.04, M['wood_light'], r=0.04)

# ---------------------------------------------------------------- lights + camera
clay.sun('key', (math.radians(52), math.radians(-14), math.radians(-30)), 4.2, angle=8)
clay.area_light('fill', (10, 0, 9), (math.radians(25), 0, 0), 16, 320, color=(1, 0.86, 0.72))
clay.area_light('rim', (10, D + 1, 7), (math.radians(-35), 0, 0), 12, 250, color=(1, 0.8, 0.6))
# level architectural camera: posts stay vertical, nothing leans
cam = clay.camera_level(scene, [(0, D, 0), (COLS, D, 0), (COLS, 0, 0), (0, 0, 0)],
                        [[0.115, 0.55], [0.885, 0.55], [0.955, 0.855], [0.045, 0.855]],
                        dict(cx=COLS / 2, cy=-40.0, cz=18.0, lens=80, shift=-0.3))

# ---------------------------------------------------------------- map JSON
proj = [clay.to_screen(scene, cam, p) for p in ((0, D, 0), (COLS, D, 0), (COLS, 0, 0), (0, 0, 0))]
blocked = [{'id': oid, 'rect': clay.cells_of(ROWS, COLS, x0, y0 / RD, x1, y1 / RD)} for oid, x0, y0, x1, y1 in blocking]
for oid, x0, y0, x1, y1 in list(blocking):
    if oid.startswith('front-'):
        rows = clay.cutaway_rows(scene, cam, ROWS, (x0 + x1) / 2, ((x0 + x1) / 2, 0.15, FRONT_H + 0.14), rd=RD)
        c0, c1 = math.floor(x0 + 0.05), math.ceil(x1 - 0.05)
        if rows and min(rows) < ROWS - 1:
            blocked.append({'id': f'{oid}-cutaway', 'rect': [c0, min(rows), c1 - c0, ROWS - min(rows)]})

door_box = {did: (x0, x1) for did, x0, x1, *_ in DOORS}
openings, hits = {}, {}
for did, (x0, x1) in door_box.items():
    openings[did] = clay.screen_box(scene, cam, [(x0 + 0.1, BY0, 0), (x1 - 0.1, BY0, NOREN_TOP - NOREN_LEN)])
    hits[did] = clay.screen_box(scene, cam, [(x0, BY0, 0), (x1, BY0, NOREN_TOP)])
openings['courtyard-door'] = hits['courtyard-door'] = clay.screen_box(
    scene, cam, [(GARDEN[1] + 0.1, BY0, 0), (COLS, BY0, DOOR_H - 0.2)])
pc = clay.to_screen(scene, cam, ((PC[0] + PC[1]) / 2, BY0 - 0.2, 1.6))

relabel = {
    'changing-door': ('男湯ののれん', '藍ののれんに白く「男」。くぐると籐かごの並ぶ脱衣所。'),
    'bath-door': ('女湯ののれん', '朱ののれんに白く「女」。奥からかすかに湯の音。'),
    'outdoor-door': ('露天風呂ののれん', '墨色ののれんの先に、岩の湯船と竹垣がのぞく。'),
    'lounge-door': ('休憩所ののれん', '緑ののれんの先に、牛乳瓶と丸い腰掛け。'),
}
src = clay.source_map('hallway')
spots = []
for sp in src['spots']:
    sp = dict(sp)
    if sp['id'] in hits:
        sp['hit'] = hits[sp['id']]
    if sp['id'] in relabel:
        sp['label'], sp['note'] = relabel[sp['id']]
    if sp['id'] == 'postcards':
        sp['fixture'] = [round(pc[0] * 1440), round(pc[1] * 811)]
    if sp['id'] == 'front':
        sp['at'] = [9, 7]
    spots.append(sp)

data = {
    'schemaVersion': 1, 'id': 'hallway', 'title': src['title'], 'description': src['description'],
    'cols': COLS, 'rows': ROWS, 'spawn': [9, 7], 'projection': proj, 'blocked': blocked,
    'spots': spots, 'water': [],
}
meta = {'openings': openings, 'anchors': {}}
print('PROJECTION', proj)
print('BLOCKED', blocked)
print('META', meta)
clay.write_outputs('hallway', 'hallway', scene, data, meta, BG, PREVIEW)
