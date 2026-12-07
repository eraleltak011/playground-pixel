"""縁側廊下 (hallway) — clay diorama built entirely from code.

Back wall, left to right:
  中庭へのガラスサッシ / 男湯 (格子戸) / 絵はがき棚 / 女湯 (格子戸) / 休憩所 (のれんだけ) / 丸窓
Side opening: 売店 (right). The サウナ is reached from inside the bath now. Front: a 2-cell opening back to 番台, with a mat.
The 露天風呂 is reached from inside the bath, not from this hall.

The 男湯 / 女湯 koshi-do slide open when you go through: besides the background this
script renders each door at 5 open positions and saves cropped frames for the game.

Run:  blender --background --python blender/hallway.py -- [--preview]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import clay  # noqa: E402
import props  # noqa: E402
from clay import blob, cyl, rbox, torus  # noqa: E402

PREVIEW = '--preview' in sys.argv
COLS, ROWS = 20, 8
WALL_H, DOOR_H = 6.2, 4.2
NOREN_TOP, NOREN_LEN = DOOR_H - 0.1, 1.55
BG = '#d8735a'
RD = 1.3                         # world depth of one map row (cells needn't be square)
D = ROWS * RD                    # floor depth
BY0, BY1 = D, D + 0.3            # back wall
DEPTH = 2.6                      # depth of the rooms seen through open doors
SLIDE_FRAMES = [0.0, 0.25, 0.5, 0.75, 1.0]

scene = clay.reset_scene()
clay.setup_render(scene, samples=16 if PREVIEW else 96)
if PREVIEW:
    scene.render.resolution_percentage = 50
M = clay.palette()
blocking = []

# id, x0, x1, kind, (noren cloth, label)
DOORS = [
    ('courtyard-door', 1.1, 3.9, 'sash', None),
    ('changing-door', 5.6, 8.4, 'bath', ('indigo', '男')),
    ('bath-door', 10.6, 13.4, 'bath', ('vermilion', '女')),
    ('lounge-door', 15.3, 17.9, 'lounge', ('moss_cloth', '休憩')),
]
SLIDING = ['bath-door']           # 女湯 only: 男湯 is closed for now
RIGHT_OPEN = (2 * RD, 4 * RD)    # shop passage (rows 4-5)
FRONT_OPEN = (9.0, 11.0)         # back to the 番台: 2 cells, like a real doorway

# ---------------------------------------------------------------- floor: engawa planks run along the hall
rbox('floor_base', -0.1, -0.1, -0.25, COLS + 0.1, D + 0.05, 0.0, M['wood_dark'], r=0.03)
strip = 0.5
for j in range(int(D / strip)):
    y0 = j * strip
    x, k = -clay.RNG.uniform(0, 2.5), 0
    while x < COLS:
        length = clay.RNG.uniform(2.6, 5.4)
        x0, x1 = max(x, 0), min(x + length, COLS)
        if x1 - x0 > 0.2:
            rbox(f'plank_{j}_{k}', x0 + 0.02, y0 + 0.02, 0, x1 - 0.02, y0 + strip - 0.02,
                 0.07 + clay.RNG.uniform(0, 0.012), M['plank'] if (j + k) % 2 == 0 else M['plank_b'],
                 r=0.03, wobble=0.004)
        x += length
        k += 1


# ---------------------------------------------------------------- walls
def wall_x(name, y0, y1, x0, x1, gaps):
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


wall_x('back', BY0, BY1, -0.3, COLS + 0.3, [(x0, x1, DOOR_H) for _, x0, x1, *_ in DOORS])
rbox('left_wall', -0.3, -0.15, 0, 0.0, BY1, WALL_H, M['plaster'], r=0.04)
wall_y('right', COLS, COLS + 0.3, -0.15, BY1, RIGHT_OPEN)

post_xs = sorted({-0.15, COLS + 0.15} | {x for _, a, b, *_ in DOORS for x in (a - 0.14, b + 0.14)})
for x in post_xs:
    rbox(f'post_{x:.2f}', x - 0.17, BY0 - 0.1, 0, x + 0.17, BY0 + 0.05, WALL_H, M['wood'], r=0.06, wobble=0.005)
for z, t in ((DOOR_H, 0.22), (WALL_H - 0.16, 0.26), (0.0, 0.16)):
    rbox(f'beam_{z}', -0.3, BY0 - 0.12, z, COLS + 0.3, BY0 + 0.03, z + t, M['wood'], r=0.06, wobble=0.005)
for side, xi, sgn, gap in (('l', 0.0, 1, None), ('r', COLS, -1, RIGHT_OPEN)):
    lo, hi = min(xi, xi + 0.12 * sgn), max(xi, xi + 0.12 * sgn)
    for y in ((-0.05, D / 2, BY0 - 0.1) if gap is None else (-0.05, gap[0] - 0.14, gap[1] + 0.14, BY0 - 0.1)):
        rbox(f'side_post_{side}_{y:.2f}', lo - 0.02, y - 0.16, 0, hi + 0.02, y + 0.16, WALL_H, M['wood'], r=0.06)
    for z, t in ((WALL_H - 0.16, 0.26), (DOOR_H, 0.2)):
        rbox(f'side_beam_{side}_{z}', lo, -0.15, z, hi, BY1, z + t, M['wood'], r=0.05)
    for (a, b) in (((-0.15, BY1),) if gap is None else ((-0.15, gap[0]), (gap[1], BY1))):
        rbox(f'side_sill_{side}_{a:.1f}', lo, a, 0, hi, b, 0.16, M['wood'], r=0.04)

# lattice transoms: only the two baths glow, the others are plain slats (less yellow overall)
for did, x0, x1, kind, _ in DOORS:
    z0, z1 = DOOR_H + 0.35, WALL_H - 0.35
    rbox(f'{did}_transom_back', x0 + 0.1, BY0 - 0.06, z0, x1 - 0.1, BY0 - 0.02, z1,
         M['paper_glow'] if kind == 'bath' else M['paper'], r=0.02)
    n = int((x1 - x0) / 0.24)
    for i in range(1, n):
        x = x0 + i * (x1 - x0) / n
        rbox(f'{did}_slat_{i}', x - 0.035, BY0 - 0.12, z0, x + 0.035, BY0 - 0.05, z1, M['wood_dark'], r=0.015)
    for z in (z0, z1):
        rbox(f'{did}_transom_rail_{z:.2f}', x0, BY0 - 0.13, z - 0.05, x1, BY0 - 0.04, z + 0.05, M['wood_dark'], r=0.02)


# ---------------------------------------------------------------- rooms behind the doors
def room_box(prefix, x0, x1, floor_mat, wall_mat=None, light=220):
    wall_mat = wall_mat or M['plaster']
    rbox(f'{prefix}_floor', x0 - 0.2, BY1, -0.05, x1 + 0.2, BY1 + DEPTH, 0.08, floor_mat, r=0.03)
    rbox(f'{prefix}_back', x0 - 0.4, BY1 + DEPTH, 0, x1 + 0.4, BY1 + DEPTH + 0.2, DOOR_H + 0.5, wall_mat, r=0.03)
    rbox(f'{prefix}_l', x0 - 0.4, BY1, 0, x0 - 0.2, BY1 + DEPTH, DOOR_H + 0.5, wall_mat, r=0.03)
    rbox(f'{prefix}_r', x1 + 0.2, BY1, 0, x1 + 0.4, BY1 + DEPTH, DOOR_H + 0.5, wall_mat, r=0.03)
    clay.point_light(f'{prefix}_light', ((x0 + x1) / 2, BY1 + DEPTH * 0.5, DOOR_H - 0.4), light,
                     color=(1, 0.76, 0.48), radius=0.5)


def changing_room(prefix, x0, x1):
    """脱衣所 glimpse: only visible while the koshi-do slides open."""
    by = BY1 + DEPTH
    room_box(prefix, x0, x1, M['wood_light'])
    rbox(f'{prefix}_shelf', x0 + 0.1, by - 0.55, 0, x1 - 0.1, by - 0.05, 1.9, M['wood'], r=0.04)
    for lv, z in enumerate((0.5, 1.15)):
        rbox(f'{prefix}_board_{lv}', x0 + 0.1, by - 0.6, z - 0.05, x1 - 0.1, by - 0.05, z, M['wood_dark'], r=0.02)
        for i in range(3):
            props.basket(f'{prefix}_basket_{lv}_{i}', x0 + 0.55 + i * (x1 - x0 - 1.1) / 2, by - 0.33, z=z, size=0.5)
    props.bench(f'{prefix}_bench', (x0 + x1) / 2, BY1 + 0.9, length=1.4)


def lounge_room(prefix, x0, x1):
    """休憩所: open behind its noren — tatami, milk counter, stools, a glowing paper window."""
    cx, by = (x0 + x1) / 2, BY1 + DEPTH
    room_box(prefix, x0, x1, M['tatami'])
    rbox(f'{prefix}_window', x0 + 0.3, by - 0.04, 1.6, x1 - 0.3, by, 3.4, M['paper_glow'], r=0.02)
    for i in range(1, 6):
        x = x0 + 0.3 + i * (x1 - x0 - 0.6) / 6
        rbox(f'{prefix}_window_bar_{i}', x - 0.03, by - 0.08, 1.6, x + 0.03, by - 0.03, 3.4, M['wood_light'], r=0.01)
    rbox(f'{prefix}_window_mid', x0 + 0.3, by - 0.08, 2.47, x1 - 0.3, by - 0.03, 2.53, M['wood_light'], r=0.01)
    rbox(f'{prefix}_counter', x0 + 0.1, by - 0.75, 0, x1 - 0.1, by - 0.2, 1.1, M['wood'], r=0.05)
    for i in range(5):
        cyl(f'{prefix}_bottle_{i}', x0 + 0.45 + i * 0.4, by - 0.45, 1.1, 1.5, 0.08, M['white'], r_top=0.05)
    for i, x in enumerate((cx - 0.6, cx + 0.6)):
        cyl(f'{prefix}_stool_{i}', x, BY1 + 1.0, 0.05, 0.62, 0.08, M['wood'])
        cyl(f'{prefix}_stool_top_{i}', x, BY1 + 1.0, 0.6, 0.72, 0.3, M['wood_light'])
        blob(f'{prefix}_zabuton_{i}', x, BY1 + 1.0, 0.76, 0.5, 0.5, 0.08, M['indigo'])


def garden(prefix, x0, x1):
    """中庭 seen through the glass sash: moss, stepping stones, stone lantern, maple."""
    rbox(f'{prefix}_ground', x0 - 0.3, BY1, -0.1, x1 + 0.3, BY1 + 3.6, 0.06, M['moss'], r=0.04)
    rbox(f'{prefix}_sky', x0 - 0.6, BY1 + 3.6, 0, x1 + 0.6, BY1 + 3.7, DOOR_H + 1.0, M['garden_glow'], r=0.02)
    for side, x in (('l', x0 - 0.35), ('r', x1 + 0.35)):        # low bamboo fences hide the edges
        for i in range(14):
            cyl(f'{prefix}_fence_{side}_{i}', x, BY1 + 0.2 + i * 0.25, 0, 2.2, 0.07, M['green'], verts=10)
    cx = (x0 + x1) / 2
    for i, (dx, dy) in enumerate(((-0.4, 0.5), (0.2, 1.1), (-0.2, 1.8), (0.4, 2.5))):
        blob(f'{prefix}_step_{i}', cx + dx, BY1 + dy, 0.08, 0.6, 0.42, 0.12, M['stone'])
    lx, ly = cx - 0.75, BY1 + 2.3
    cyl(f'{prefix}_lantern_base', lx, ly, 0.05, 0.25, 0.32, M['stone'], verts=8)
    cyl(f'{prefix}_lantern_pole', lx, ly, 0.25, 0.9, 0.1, M['stone'], verts=8)
    rbox(f'{prefix}_lantern_box', lx - 0.25, ly - 0.25, 0.9, lx + 0.25, ly + 0.25, 1.35, M['stone'], r=0.05)
    rbox(f'{prefix}_lantern_fire', lx - 0.15, ly - 0.27, 0.98, lx + 0.15, ly + 0.2, 1.27, M['lamp'], r=0.03)
    cyl(f'{prefix}_lantern_roof', lx, ly, 1.35, 1.6, 0.48, M['stone'], verts=8, r_top=0.08)
    cyl(f'{prefix}_maple_trunk', cx + 0.7, BY1 + 3.0, 0, 2.6, 0.09, M['wood_dark'], verts=10)
    for i in range(28):
        a = i * 2.39
        rr = 0.3 + (i % 5) * 0.15
        blob(f'{prefix}_maple_{i}', cx + 0.6 + 0.8 * rr * math.cos(a), BY1 + 2.8 + 0.35 * math.sin(a),
             2.6 + 0.5 * math.sin(a * 1.3), 0.6, 0.5, 0.45, M['maple'] if i % 3 else M['maple_b'])
    for i in range(5):
        blob(f'{prefix}_shrub_{i}', x0 + 0.3 + i * 0.6, BY1 + 3.2, 0.3, 0.7, 0.5, 0.5, M['moss'])
    clay.point_light(f'{prefix}_sun', (cx, BY1 + 1.8, 3.4), 200, color=(1, 0.88, 0.62), radius=1.0)


for did, x0, x1, kind, cloth in DOORS:
    rbox(f'{did}_sill', x0, BY0 - 0.02, 0, x1, BY1 + 0.02, 0.1, M['wood_dark'], r=0.03)
    if kind == 'sash':
        garden(did, x0, x1)
        clay.sash(f'{did}_sash', x0, x1, BY0 + 0.05, DOOR_H, M['wood_light'], open_frac=0.0)
    elif kind == 'bath':
        changing_room(did, x0, x1)
        clay.lattice_door(f'{did}_door', x0, x1, BY0 + 0.05, DOOR_H, M['wood'],
                          M['paper_glow'] if did in SLIDING else M['paper'], bars=7)
        if did not in SLIDING:     # 男湯: closed for now
            clay.sign(f'{did}_closed', (x0 + x1) / 2, BY0 - 0.05, 1.7, 1.1, 0.5, M['wood_light'], '準備中',
                      M['wood_dark'], size=0.3)
    else:
        lounge_room(did, x0, x1)
    if cloth:
        clay.noren(did, x0 + 0.05, x1 - 0.05, BY0 - 0.25, NOREN_TOP, NOREN_LEN, M[cloth[0]], M['wood_light'],
                   M['paper'], label=cloth[1], label_mat=M['white'], panels=3)

# round window at the closed right end of the hall
RW = (19.0, 2.75, 0.62)
torus('round_window_rim', RW[0], BY0 - 0.08, RW[1], RW[2], 0.08, M['wood'])
cyl('round_window_glow', RW[0], BY0 - 0.02, -0.02, 0.02, RW[2] - 0.04, M['garden_glow'], rot=(math.pi / 2, 0, 0)).location.z = RW[1]
for i in range(-2, 3):
    rbox(f'round_window_bar_{i}', RW[0] + i * 0.22 - 0.025, BY0 - 0.1, RW[1] - math.sqrt(max(0, RW[2] ** 2 - (i * 0.22) ** 2)),
         RW[0] + i * 0.22 + 0.025, BY0 - 0.06, RW[1] + math.sqrt(max(0, RW[2] ** 2 - (i * 0.22) ** 2)), M['wood_dark'], r=0.01)

# side passages: warm wood corridors turning out of view
for side, xa, xb, (a, b) in (('shop', COLS, COLS + 1.1, RIGHT_OPEN),):
    rbox(f'{side}_floor', xa, a - 0.2, -0.05, xb, b + 0.2, 0.07, M['plank'], r=0.03)
    rbox(f'{side}_wall_back', xa, b + 0.1, 0, xb, b + 0.3, DOOR_H + 0.5, M['plaster'], r=0.03)
    end = xa if side == 'sauna' else xb
    rbox(f'{side}_wall_end', end - 0.1, a - 0.2, 0, end + 0.1, b + 0.3, DOOR_H + 0.5,
         M['wood'] if side == 'sauna' else M['plaster'], r=0.03)
    clay.point_light(f'{side}_light', ((xa + xb) / 2, (a + b) / 2, DOOR_H - 0.5), 120, color=(1, 0.74, 0.45))
# left wall: a notice board where the sauna passage used to be
rbox('notice_board', 0.0, 3.2, 1.6, 0.1, 5.4, 3.2, M['wood'], r=0.04)
for i, (yy, zz, mat) in enumerate(((3.5, 2.4, 'card_a'), (4.2, 2.6, 'card_b'), (4.8, 2.2, 'card_a'), (3.9, 1.9, 'card_b'))):
    rbox(f'notice_{i}', 0.1, yy - 0.25, zz - 0.3, 0.13, yy + 0.25, zz + 0.3, M[mat], r=0.01)
for i in range(3):
    cyl(f'shop_milk_{i}', COLS + 0.85, RIGHT_OPEN[0] + 0.6 + i * 0.35, 1.0, 1.45, 0.1, M['white'], r_top=0.06)
rbox('shop_shelf', COLS + 0.7, RIGHT_OPEN[0] + 0.2, 0.9, COLS + 1.0, RIGHT_OPEN[1], 1.0, M['wood'], r=0.03)

# ---------------------------------------------------------------- lanterns, postcards, props
for i, x in enumerate((0.55, 4.75, 9.5, 14.35)):
    clay.lantern(f'lantern_{i}', x, BY0 - 0.02, 3.4 if x != 9.5 else 3.5, M['wood_dark'], M['lamp'])

PC = (8.95, 10.05)
rbox('pc_back', PC[0], BY0 - 0.12, 0.95, PC[1], BY0 - 0.02, 2.25, M['wood'], r=0.04)
for k, z in enumerate((1.0, 1.42, 1.84)):
    rbox(f'pc_board_{k}', PC[0], BY0 - 0.32, z, PC[1], BY0 - 0.08, z + 0.06, M['wood'], r=0.02)
    for c in range(2):
        card = rbox(f'pc_card_{k}_{c}', PC[0] + 0.1 + c * 0.47, BY0 - 0.2, z + 0.06, PC[0] + 0.5 + c * 0.47,
                    BY0 - 0.15, z + 0.38, M['card_a'] if (k + c) % 2 else M['card_b'], r=0.02)
        card.rotation_euler = (-0.15, 0, 0)
        blob(f'pc_mark_{k}_{c}', PC[0] + 0.3 + c * 0.47, BY0 - 0.23, z + 0.24, 0.14, 0.03, 0.12,
             M['maple'] if (k + c) % 2 else M['green'])

props.plant('plant', 0.55, D - 0.5, size=1.05)
blocking.append(('plant', 0.05, D - 1.0, 1.0, D))
for did, x0, x1, *_ in DOORS[1:3]:
    props.mat(f'mat_{did}', (x0 + x1) / 2, D - 0.55, w=x1 - x0 - 0.3, d=0.62)
props.bench('bench', 14.35, D - 0.38, length=1.45)
props.basket('bench_basket', 14.05, D - 0.4, z=0.5, size=0.72)
blocking.append(('bench', 13.6, D - 0.65, 15.1, D))
props.vending('vending', COLS - 0.42, 6.6, rot=-math.pi / 2)
blocking.append(('vending', COLS - 0.75, 6.1, COLS, 7.1))
props.plant('plant_r', COLS - 0.55, D - 0.5, size=0.9)
blocking.append(('plant-right', COLS - 1.0, D - 1.0, COLS, D))

# ---------------------------------------------------------------- roof
clay.kawara_back('roof_back', -0.6, COLS + 0.6, BY0 + 0.15, WALL_H + 0.15, M['roof'])
clay.kawara_side('roof_l', -0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], -0.25)
clay.kawara_side('roof_r', COLS + 0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], 0.25)

# ---------------------------------------------------------------- front: rails, a 2-cell exit, a mat that says "out"
FRONT_H = 0.6
for side, (x0, x1) in (('l', (-0.3, FRONT_OPEN[0])), ('r', (FRONT_OPEN[1], COLS + 0.3))):
    clay.front_rail(f'front_{side}', x0, x1, FRONT_H, M['plaster'], M['wood'], M['stone'], M['moss'], y=-0.3)
    blocking.append((f'front-rail-{"left" if side == "l" else "right"}', max(x0, 0), 0, min(x1, COLS), 0.15))
for x in FRONT_OPEN:                                  # posts framing the exit
    rbox(f'exit_post_{x}', x - 0.12, -0.42, 0, x + 0.12, -0.18, FRONT_H + 0.6, M['wood'], r=0.05)
rbox('front_step', FRONT_OPEN[0] + 0.05, -0.6, -0.1, FRONT_OPEN[1] - 0.05, 0.0, 0.04, M['wood_light'], r=0.04)
ex0, ex1 = FRONT_OPEN[0] + 0.1, FRONT_OPEN[1] - 0.1          # indigo-bordered mat: "the way out"
rbox('exit_mat_edge', ex0, 0.05, 0.06, ex1, 1.45, 0.11, M['indigo'], r=0.04, wobble=0.004)
rbox('exit_mat_body', ex0 + 0.14, 0.19, 0.08, ex1 - 0.14, 1.31, 0.125, props.mats()['mat'], r=0.03)
clay.text('exit_mat_mark', 'ゆ', (ex0 + ex1) / 2, 0.75, 0.13, 0.6, M['indigo']).rotation_euler = (0, 0, 0)

# ---------------------------------------------------------------- lights + camera
clay.sun('key', (math.radians(52), math.radians(-14), math.radians(-30)), 4.2, angle=8)
clay.area_light('fill', (10, 0, 9), (math.radians(25), 0, 0), 16, 320, color=(1, 0.86, 0.72))
clay.area_light('rim', (10, D + 1, 7), (math.radians(-35), 0, 0), 12, 250, color=(1, 0.8, 0.6))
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

openings, hits, doors = {}, {}, {}
for did, x0, x1, kind, cloth in DOORS:
    top = NOREN_TOP - NOREN_LEN if cloth else DOOR_H - 0.2
    openings[did] = clay.screen_box(scene, cam, [(x0 + 0.1, BY0, 0), (x1 - 0.1, BY0, top)])
    hits[did] = clay.screen_box(scene, cam, [(x0, BY0, 0), (x1, BY0, NOREN_TOP if cloth else DOOR_H)])
    if did in SLIDING:
        b = clay.screen_box(scene, cam, [(x0 - 0.05, BY0, 0), (x1 + 0.05, BY0, DOOR_H + 0.05)])
        px = [int(b[0] * 1440) - 2, int(b[1] * 811) - 2, int(b[2] * 1440) + 2, int(b[3] * 811) + 2]
        doors[did] = {'rect': [px[0], px[1], px[2] - px[0], px[3] - px[1]], 'frames': len(SLIDE_FRAMES)}
pc = clay.to_screen(scene, cam, ((PC[0] + PC[1]) / 2, BY0 - 0.2, 1.6))

relabel = {
    'changing-door': ('男湯ののれん', '藍ののれんに白く「男」。格子戸に「準備中」の札。'),
    'bath-door': ('女湯ののれん', '朱ののれんに白く「女」。格子戸を引くと脱衣所。'),
    'lounge-door': ('休憩所ののれん', '緑ののれんの先に、畳と牛乳瓶。障子窓があかるい。'),
    'courtyard-door': ('中庭へのガラス戸', 'ガラス戸の向こうに、石灯籠と紅葉の小さな中庭。'),
}
where = {'courtyard-door': [2, 0], 'front': [9, 7]}
src = clay.source_map('hallway')
spots = []
for sp in src['spots']:
    if sp['id'] in ('outdoor-door', 'sauna-door'):   # these now open from inside the bath
        continue
    sp = dict(sp, at=where.get(sp['id'], sp['at']))
    if sp['id'] == 'changing-door':
        sp.pop('room', None)                  # 男湯: inspect only for now
    if sp['id'] == 'bath-door':
        sp['room'] = 'changing'
    if sp['id'] in hits:
        sp['hit'] = hits[sp['id']]
    if sp['id'] in relabel:
        sp['label'], sp['note'] = relabel[sp['id']]
    if sp['id'] == 'postcards':
        sp['fixture'] = [round(pc[0] * 1440), round(pc[1] * 811)]
    if sp['id'] == 'front':
        sp['note'] = '足ふきマットの先が番台への出口。'
    spots.append(sp)

data = {
    'schemaVersion': 1, 'id': 'hallway', 'title': src['title'],
    'description': '板張りの縁側。男湯と女湯の格子戸、休憩所、中庭へのガラス戸。',
    'cols': COLS, 'rows': ROWS, 'spawn': [9, 7], 'projection': proj, 'blocked': blocked,
    'spots': spots, 'water': [],
    'occluders': clay.rail_occluders(scene, cam, [(-0.3, FRONT_OPEN[0]), (FRONT_OPEN[1], COLS + 0.3)], FRONT_H),
}
meta = {'openings': openings, 'anchors': {}, 'doors': {'hallway': doors}}
print('PROJECTION', proj)
print('BLOCKED', blocked)
print('DOORS', doors)
clay.write_outputs('hallway', 'hallway', scene, data, meta, BG, PREVIEW)

# ---------------------------------------------------------------- sliding-door frames for the game
if not PREVIEW:
    door_dir = os.path.join(clay.DEMO, 'game', 'public', 'art', 'doors')
    os.makedirs(door_dir, exist_ok=True)
    panel = {}
    for did in SLIDING:
        x0, x1 = next((d[1], d[2]) for d in DOORS if d[0] == did)
        pre = f'{did}_door_'
        panel[did] = ([o for o in scene.objects if o.name.startswith((pre + 'frame_1_', pre + 'bar_1_', pre + 'paper_1'))],
                      (x1 - x0) / 2)
    base_x = {o.name: o.location.x for objs, _ in panel.values() for o in objs}
    for k, frac in enumerate(SLIDE_FRAMES):
        if k == 0:
            raw = os.path.join(clay.DEMO, 'out', 'hallway.png')
        else:
            for objs, w in panel.values():
                for o in objs:
                    o.location.x = base_x[o.name] - w * 0.92 * frac
            raw = os.path.join(clay.DEMO, 'out', f'hallway-slide-{k}.png')
            scene.render.filepath = raw
            scene.render.image_settings.file_format = 'PNG'
            scene.render.image_settings.color_mode = 'RGBA'
            clay.bpy.ops.render.render(write_still=True)
        rgb = clay.flat_array(raw, BG)
        for did, d in doors.items():
            clay.save_rgb(clay.crop_px(rgb, d['rect']), os.path.join(door_dir, f'hallway-{did}-{k}.webp'), quality=92)
        print('SLIDE FRAME', k)
