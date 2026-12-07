"""脱衣所 (changing, 女湯) — clay diorama built entirely from code.

縁側 → 女湯ののれん → here → glass sliding door at the back → 大浴場.
Left: 籐かご棚 and a 檜の腰掛け. Right: 鏡台 with round mirrors, 体重計. Back: shoji windows
either side of the bath door, a 「ゆ」 noren over it, a fan in the corner.

Run:  blender --background --python blender/changing.py -- [--preview]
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
WALL_H, DOOR_H = 5.2, 3.9
BG = '#d8735a'
BY0, BY1 = D, D + 0.3
WIN_Z0, WIN_Z1 = 1.2, 3.9
DOOR_X = (6.55, 8.45)            # glass door to the bath, spot [7,0]
SLIDE_FRAMES = [0.0, 0.25, 0.5, 0.75, 1.0]

scene = clay.reset_scene()
clay.setup_render(scene, samples=16 if PREVIEW else 96)
if PREVIEW:
    scene.render.resolution_percentage = 50
M = clay.palette()
P = props.mats()
C = lambda name, h, **kw: clay.clay(name, clay.hexrgb(h), **kw)  # noqa: E731
M.update({
    'shoji': clay.clay('shoji_glow', clay.hexrgb('#f8e8c4'), emit=clay.hexrgb('#ffd59a'), emit_strength=0.9, sss=0.5),
    'bamboo_shadow': C('bamboo_shadow', '#b9a56a', bump=0.2),
    'mirror': C('vanity_mirror', '#d6e2dc', rough=0.03, metallic=0.85, bump=0.0),
    'cream': C('cream', '#ece0c4', rough=0.35, coat=0.5, bump=0.15),
    'dial': C('dial', '#fbf6ea', rough=0.3, coat=0.6, bump=0.05),
    'needle': C('needle', '#c8483a', rough=0.3),
    'scale_pad': C('scale_pad', '#7f9a6a', rough=0.6, bump=0.6, scale=20),
    'fan_blue': C('fan_blue', '#8fb8c8', rough=0.3, coat=0.6, bump=0.1),
    'towel_b': C('towel_b', '#5d6fa8', rough=0.95, bump=0.6, scale=60, sss=0.2),
})
blocking = []

# ---------------------------------------------------------------- floor: hinoki boards + goza mats
rbox('floor_base', -0.1, -0.1, -0.25, COLS + 0.1, D + 0.05, 0.0, M['wood_dark'], r=0.03)
strip = 0.55
for j in range(int(D / strip) + 1):
    y0 = j * strip
    if y0 >= D - 0.05:
        break
    x, k = -clay.RNG.uniform(0, 2.5), 0
    while x < COLS:
        length = clay.RNG.uniform(2.4, 5.0)
        x0, x1 = max(x, 0), min(x + length, COLS)
        if x1 - x0 > 0.2:
            rbox(f'plank_{j}_{k}', x0 + 0.02, y0 + 0.02, 0, x1 - 0.02, min(y0 + strip, D) - 0.02,
                 0.07 + clay.RNG.uniform(0, 0.012), M['plank'] if (j + k) % 2 == 0 else M['plank_b'],
                 r=0.03, wobble=0.004)
        x += length
        k += 1
props.mat('bath_mat', sum(DOOR_X) / 2, D - 0.75, w=2.2, d=0.9)
props.mat('mid_mat', 7.0, 4.6, w=3.2, d=1.4)

# ---------------------------------------------------------------- walls + timber
rbox('left_wall', -0.3, -0.15, 0, 0.0, BY1, WALL_H, M['plaster'], r=0.04)
rbox('right_wall', COLS, -0.15, 0, COLS + 0.3, BY1, WALL_H, M['plaster'], r=0.04)
rbox('back_low', -0.3, BY0, 0, COLS + 0.3, BY1, WIN_Z0, M['plaster'], r=0.04)
rbox('back_high', -0.3, BY0, WIN_Z1, COLS + 0.3, BY1, WALL_H, M['plaster'], r=0.04)
for (a, b) in ((-0.3, 0.6), (DOOR_X[0] - 0.4, DOOR_X[1] + 0.4), (COLS - 0.6, COLS + 0.3)):
    rbox(f'back_mid_{a:.1f}', a, BY0, WIN_Z0, b, BY1, WIN_Z1, M['plaster'], r=0.04)
# cut the bath door out of the low wall and mid piece
for n in ('back_low', f'back_mid_{DOOR_X[0] - 0.4:.1f}'):
    clay.bpy.data.objects.remove(clay.bpy.data.objects[n])
for (a, b) in ((-0.3, DOOR_X[0]), (DOOR_X[1], COLS + 0.3)):
    rbox(f'back_low_{a:.1f}', a, BY0, 0, b, BY1, WIN_Z0, M['plaster'], r=0.04)
for (a, b) in ((DOOR_X[0] - 0.4, DOOR_X[0]), (DOOR_X[1], DOOR_X[1] + 0.4)):
    rbox(f'door_jamb_{a:.1f}', a, BY0, WIN_Z0, b, BY1, WIN_Z1, M['plaster'], r=0.04)
rbox('door_head', DOOR_X[0], BY0, DOOR_H, DOOR_X[1], BY1, WIN_Z1, M['plaster'], r=0.03)
rbox('door_sill', DOOR_X[0], BY0 - 0.05, 0, DOOR_X[1], BY1 + 0.05, 0.09, M['wood_dark'], r=0.03)
# wainscot boards under the windows
for i in range(int(COLS / 0.3)):
    x = i * 0.3
    if DOOR_X[0] - 0.05 < x + 0.15 < DOOR_X[1] + 0.05:
        continue
    rbox(f'wainscot_{i}', x + 0.02, BY0 - 0.06, 0.1, x + 0.28, BY0, WIN_Z0 - 0.12, M['wood_light'], r=0.02)
for x in (-0.15, DOOR_X[0] - 0.42, DOOR_X[0] - 0.08, DOOR_X[1] + 0.08, DOOR_X[1] + 0.42, COLS + 0.15):
    rbox(f'post_{x:.2f}', x - 0.15, BY0 - 0.1, 0, x + 0.15, BY0 + 0.05, WALL_H, M['wood'], r=0.06, wobble=0.005)
for z, t in ((WIN_Z0 - 0.12, 0.16), (WIN_Z1, 0.22), (WALL_H - 0.18, 0.26)):
    rbox(f'rail_{z:.2f}', -0.3, BY0 - 0.12, z, COLS + 0.3, BY0 + 0.04, z + t, M['wood'], r=0.06, wobble=0.004)
for side, xi in (('l', 0.0), ('r', COLS)):
    for y in (-0.05, D * 0.5, BY0 - 0.1):
        rbox(f'side_post_{side}_{y:.1f}', xi - 0.16, y - 0.16, 0, xi + 0.16, y + 0.16, WALL_H, M['wood'], r=0.06)
    for z, t in ((2.6, 0.16), (WALL_H - 0.16, 0.26)):
        rbox(f'side_beam_{side}_{z}', xi - 0.14, -0.15, z, xi + 0.14, BY1, z + t, M['wood'], r=0.05)

# shoji windows with bamboo shadows, either side of the door
for k, (x0, x1) in enumerate(((0.6, DOOR_X[0] - 0.4), (DOOR_X[1] + 0.4, COLS - 0.6))):
    rbox(f'shoji_{k}', x0, BY0 - 0.03, WIN_Z0, x1, BY0, WIN_Z1, M['shoji'], r=0.01)
    for i in range(1, int((x1 - x0) / 0.55)):
        x = x0 + i * (x1 - x0) / int((x1 - x0) / 0.55)
        rbox(f'shoji_bar_{k}_{i}', x - 0.025, BY0 - 0.08, WIN_Z0, x + 0.025, BY0 - 0.03, WIN_Z1, M['wood_light'], r=0.01)
    for j in range(1, 4):
        z = WIN_Z0 + j * (WIN_Z1 - WIN_Z0) / 4
        rbox(f'shoji_rail_{k}_{j}', x0, BY0 - 0.08, z - 0.025, x1, BY0 - 0.03, z + 0.025, M['wood_light'], r=0.01)
    for i in range(3):                                   # bamboo shadows on the paper
        bx = x0 + 0.6 + i * (x1 - x0 - 1.2) / 2
        rbox(f'bamboo_sh_{k}_{i}', bx - 0.05, BY0 - 0.035, WIN_Z0 + 0.1, bx + 0.05, BY0 - 0.032, WIN_Z1 - 0.1,
             M['bamboo_shadow'], r=0.01)
        for j in range(3):
            leaf = rbox(f'bamboo_leaf_{k}_{i}_{j}', bx, BY0 - 0.036, WIN_Z1 - 0.6 - j * 0.6, bx + 0.45,
                        BY0 - 0.033, WIN_Z1 - 0.52 - j * 0.6, M['bamboo_shadow'], r=0.02)
            leaf.rotation_euler = (0, 0.5 * (1 if j % 2 else -1), 0)

# glass sliding door to the bath, steam glow behind it, short 「ゆ」 noren
rbox('bath_beyond', DOOR_X[0] - 0.3, BY1 + 0.8, 0, DOOR_X[1] + 0.3, BY1 + 0.9, DOOR_H, M['garden_glow'], r=0.02)
rbox('bath_beyond_floor', DOOR_X[0] - 0.3, BY1, -0.05, DOOR_X[1] + 0.3, BY1 + 0.9, 0.05, M['white'], r=0.02)
clay.sash('bath_sash', DOOR_X[0], DOOR_X[1], BY0 + 0.05, DOOR_H, M['wood_light'], kick=0.6)
clay.noren('yu', DOOR_X[0] - 0.05, DOOR_X[1] + 0.05, BY0 - 0.22, DOOR_H + 0.25, 1.0, M['vermilion'], M['wood_light'],
           M['paper'], label='ゆ', label_mat=M['white'], panels=2)

# ---------------------------------------------------------------- 籐かご棚 (left wall) + 腰掛け
SH = (0.05, 1.25, 3.0, 8.4)                         # x0, x1, y0, y1
rbox('shelf_back', SH[0], SH[2], 0, SH[0] + 0.1, SH[3], 2.75, M['wood'], r=0.03)
for z in (0.0, 0.9, 1.8, 2.7):
    rbox(f'shelf_board_{z}', SH[0], SH[2], z, SH[1], SH[3], z + 0.08, M['wood_light'], r=0.03)
for i in (0, 6):                                     # open shelves: only end panels, so the baskets show
    y = SH[2] + i * (SH[3] - SH[2]) / 6
    rbox(f'shelf_div_{i}', SH[0], y - 0.05, 0, SH[1], y + 0.05, 2.78, M['wood_light'], r=0.03)
TAG = None
for lv, z in enumerate((0.08, 0.98, 1.88)):
    for i in range(6):
        y = SH[2] + (i + 0.5) * (SH[3] - SH[2]) / 6
        if lv == 0 and i in (1, 4):          # folded towels on the bottom row
            for t in range(2):
                rbox(f'towel_{i}_{t}', 0.25, y - 0.32, z + t * 0.16, 1.05, y + 0.32, z + 0.14 + t * 0.16,
                     M['towel_b'] if t else P['terry'], r=0.06)
            continue
        props.basket(f'basket_{lv}_{i}', 0.85, y, rot=math.pi / 2, z=z + 0.02, size=0.82)
        if lv == 1 and i == 3:
            TAG = (1.25, y, z + 0.3)
props.plant('shelf_plant', 0.65, 4.0, z=2.78, size=0.8)
blob('shelf_vase', 0.65, 7.2, 3.05, 0.45, 0.45, 0.55, P['glaze'])
for i in range(6):
    blob(f'shelf_flower_{i}', 0.65 + 0.18 * math.cos(i * 1.2), 7.2 + 0.18 * math.sin(i * 1.2), 3.45 + 0.1 * (i % 3),
         0.2, 0.2, 0.17, M['pink'] if i % 2 else M['blossom_white'])
blocking.append(('basket-shelf', 0.0, SH[2], SH[1] + 0.05, SH[3]))
props.bench('bench', 2.55, 2.55, rot=math.pi / 2, length=1.9)
props.basket('laundry', 0.95, 2.0, z=0.0, size=1.5)            # laundry basket fills the corner behind the bench
props.basket('laundry_b', 0.9, 1.0, z=0.0, size=1.2)
blocking.append(('laundry', 0.0, 0.3, 2.2, 3.0))
blocking.append(('bench', 2.25, 1.55, 2.85, 3.55))

# ---------------------------------------------------------------- 鏡台 (right wall) + 体重計 + fan
VX = COLS - 0.05
rbox('vanity_top', VX - 0.9, 3.6, 1.1, VX, 8.0, 1.22, M['wood_light'], r=0.04)
for y in (3.75, 7.85):
    rbox(f'vanity_leg_{y}', VX - 0.85, y - 0.08, 0, VX - 0.7, y + 0.08, 1.1, M['wood'], r=0.03)
rbox('vanity_apron', VX - 0.9, 3.6, 0.85, VX - 0.82, 8.0, 1.1, M['wood'], r=0.02)
for k, y in enumerate((4.75, 6.85)):
    rim = torus(f'mirror_rim_{k}', VX - 0.04, y, 2.3, 0.62, 0.07, M['wood'], rot=(math.pi / 2, 0, math.pi / 2))
    disc = cyl(f'mirror_{k}', VX - 0.06, y, -0.02, 0.02, 0.57, M['mirror'], rot=(0, math.pi / 2, 0))
    disc.location = (VX - 0.06, y, 2.3)
    sx = VX - 1.5                                    # round stool
    cyl(f'vstool_leg_{k}', sx, y, 0, 0.55, 0.08, M['wood'])
    cyl(f'vstool_top_{k}', sx, y, 0.55, 0.68, 0.3, M['wood_light'])
for i, mat in enumerate((M['cream'], P['glaze'], M['cream'])):
    cyl(f'vanity_jar_{i}', VX - 0.45, 5.6 + i * 0.32, 1.22, 1.45, 0.1, mat, verts=16, r_top=0.08)
rbox('vanity_towels', VX - 0.75, 7.2, 1.22, VX - 0.15, 7.75, 1.5, P['terry'], r=0.06)
blob('hairbrush', VX - 0.45, 4.2, 1.27, 0.5, 0.14, 0.08, M['wood'])
blocking.append(('vanity', VX - 0.95, 3.55, COLS, 8.05))
blocking.append(('vanity-stools', VX - 1.85, 4.4, VX - 1.15, 7.2))
# needle scale (体重計)
SC = (12.9, 1.55)
rbox('scale_base', SC[0] - 0.42, SC[1] - 0.4, 0, SC[0] + 0.42, SC[1] + 0.4, 0.18, M['cream'], r=0.06)
rbox('scale_pad', SC[0] - 0.32, SC[1] - 0.3, 0.18, SC[0] + 0.32, SC[1] + 0.2, 0.21, M['scale_pad'], r=0.04)
rbox('scale_post', SC[0] - 0.08, SC[1] + 0.22, 0.18, SC[0] + 0.08, SC[1] + 0.36, 1.5, M['cream'], r=0.04)
cyl('scale_head', SC[0], SC[1] + 0.3, 1.45, 1.65, 0.36, M['cream'], rot=(math.pi / 2, 0, 0)).location = (SC[0], SC[1] + 0.3, 1.8)
cyl('scale_dial', SC[0], SC[1] + 0.18, 1.45, 1.47, 0.3, M['dial'], rot=(math.pi / 2, 0, 0)).location = (SC[0], SC[1] + 0.19, 1.8)
nd = rbox('scale_needle', SC[0] - 0.012, SC[1] + 0.16, 1.8, SC[0] + 0.012, SC[1] + 0.17, 2.05, M['needle'], r=0.005)
nd.rotation_euler = (0, 0.5, 0)
blocking.append(('scale', SC[0] - 0.45, SC[1] - 0.45, SC[0] + 0.45, SC[1] + 0.45))
# electric fan in the back-left corner
FX, FY = 1.9, D - 0.6
cyl('fan_base', FX, FY, 0, 0.1, 0.32, M['fan_blue'])
cyl('fan_pole', FX, FY, 0.1, 1.5, 0.05, M['white'])
cage = torus('fan_cage', FX, FY - 0.1, 1.75, 0.42, 0.035, M['white'])
for i in range(3):
    b = blob(f'fan_blade_{i}', FX, FY - 0.12, 1.75, 0.5, 0.05, 0.2, M['fan_blue'])
    b.rotation_euler = (0, i * math.tau / 3, 0)
blob('fan_hub', FX, FY - 0.16, 1.75, 0.16, 0.12, 0.16, M['white'])
blocking.append(('fan', FX - 0.4, FY - 0.4, FX + 0.4, D))
props.plant('corner_plant', COLS - 0.6, D - 0.55, size=1.0)
blocking.append(('plant', COLS - 1.05, D - 1.0, COLS, D))

# lanterns on the side walls
for i, (wx, y, sgn) in enumerate(((0.0, 9.6, 1), (COLS, 2.6, -1), (COLS, 9.0, -1))):
    x0, x1 = sorted((wx, wx + 0.32 * sgn))
    rbox(f'lantern_{i}', x0, y - 0.25, 3.4 - 0.32, x1, y + 0.25, 3.4 + 0.32, M['wood_dark'], r=0.05)
    g0, g1 = sorted((wx + 0.03 * sgn, wx + 0.34 * sgn))
    rbox(f'lantern_{i}_glow', g0, y - 0.19, 3.15, g1, y + 0.19, 3.65, M['lamp'], r=0.04)
    clay.point_light(f'lantern_{i}_light', (wx + 0.6 * sgn, y, 3.4), 90, color=(1, 0.66, 0.34), radius=0.45)

# ---------------------------------------------------------------- roof + front
clay.kawara_back('roof_back', -0.6, COLS + 0.6, BY0 + 0.15, WALL_H + 0.15, M['roof'])
clay.kawara_side('roof_l', -0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], -0.25)
clay.kawara_side('roof_r', COLS + 0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], 0.25)
FRONT_H, FRONT_OPEN = 0.6, (6.0, 9.0)
for side, (x0, x1) in (('l', (-0.3, FRONT_OPEN[0])), ('r', (FRONT_OPEN[1], COLS + 0.3))):
    clay.front_rail(f'front_{side}', x0, x1, FRONT_H, M['plaster'], M['wood'], M['stone'], M['moss'], y=-0.3)
    blocking.append((f'front-rail-{"left" if side == "l" else "right"}', max(x0, 0), 0, min(x1, COLS), 0.15))
for x in FRONT_OPEN:
    rbox(f'exit_post_{x}', x - 0.12, -0.42, 0, x + 0.12, -0.18, FRONT_H + 0.6, M['wood'], r=0.05)
rbox('front_step', FRONT_OPEN[0] + 0.05, -0.6, -0.1, FRONT_OPEN[1] - 0.05, 0.0, 0.04, M['wood_light'], r=0.04)

# ---------------------------------------------------------------- lights + camera
clay.sun('key', (math.radians(50), math.radians(-12), math.radians(-25)), 3.6, angle=8)
clay.area_light('fill', (7, 0, 8), (math.radians(25), 0, 0), 14, 300, color=(1, 0.86, 0.72))
clay.area_light('rim', (7, D + 1, 6), (math.radians(-35), 0, 0), 12, 220, color=(1, 0.85, 0.65))
clay.point_light('shoji_bounce', (7, D - 1.5, 2.5), 150, color=(1, 0.86, 0.6), radius=2.0)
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
door_rect = clay.px_rect(scene, cam, [(DOOR_X[0] - 0.1, BY0, 0), (DOOR_X[1] + 0.1, BY0, DOOR_H + 0.1)])
openings = {
    'entry': clay.screen_box(scene, cam, [(FRONT_OPEN[0] + 0.1, -0.3, 0), (FRONT_OPEN[1] - 0.1, -0.3, 1.3)]),
    'bath-door': clay.screen_box(scene, cam, [(DOOR_X[0] + 0.1, BY0, 0), (DOOR_X[1] - 0.1, BY0, DOOR_H - 1.1)]),
}
spots = [
    {'id': 'entry', 'label': 'のれん前', 'at': [7, 10], 'note': '縁側廊下へ戻る。朱ののれんの内側。'},
    {'id': 'baskets', 'label': '籐かごの棚', 'at': [2, 5], 'note': '籐の丸かごが並ぶ棚。空いたかごに札をかけられる。'},
    {'id': 'bath-door', 'label': '大浴場への戸', 'at': [7, 0], 'room': 'bath',
     'note': '「ゆ」ののれんの奥、湯気でくもったガラス戸。'},
    {'id': 'vanity', 'label': '鏡台', 'at': [11, 5], 'note': '丸い鏡が二つ。低い丸椅子とブラシ、たたんだタオル。'},
    {'id': 'scale-changing-bench', 'label': '檜の腰掛けの横', 'at': [3, 8], 'note': '長い腰掛けのそばで、座面とひざの高さを見比べる。'},
    {'id': 'scale', 'label': '針の体重計', 'at': [11, 9], 'note': 'きなり色の体重計。丸い文字盤の赤い針。'},
]
for sp in spots:
    if sp['id'] in openings:
        sp['hit'] = openings[sp['id']]
data = {
    'schemaVersion': 1, 'id': 'changing', 'title': '脱衣所',
    'description': '女湯の脱衣所。籐かご棚、鏡台、体重計。奥のガラス戸から大浴場へ。',
    'cols': COLS, 'rows': ROWS, 'spawn': [7, 8], 'projection': proj, 'blocked': blocked,
    'spots': spots, 'water': [],
    'occluders': clay.rail_occluders(scene, cam, [(-0.3, FRONT_OPEN[0]), (FRONT_OPEN[1], COLS + 0.3)], FRONT_H),
}
meta = {
    'room': 'changing', 'openings': openings, 'anchors': {'changingTag': clay.px(scene, cam, TAG)},
    'doors': {'changing': {'bath-door': {'rect': door_rect, 'frames': len(SLIDE_FRAMES)}}},
    'light': {'window': clay.screen_box(scene, cam, [(0.6, BY0, WIN_Z0), (COLS - 0.6, BY0, WIN_Z1)]),
              'lights': [S((0.4, 9.6, 3.4)) + [0.05], S((COLS - 0.4, 2.6, 3.4)) + [0.05], S((COLS - 0.4, 9.0, 3.4)) + [0.05]],
              'reflections': [S((4.5, 5.0, 0)) + [0.25], S((10.0, 5.0, 0)) + [0.22]]},
}
print('PROJECTION', proj)
print('BLOCKED', blocked)
clay.write_outputs('changing', 'changing', scene, data, meta, BG, PREVIEW)
if not PREVIEW:
    w = (DOOR_X[1] - DOOR_X[0]) / 2
    clay.render_slide_frames(scene, 'changing', BG,
                             {'bath-door': (['bath_sash_frame_1_', 'bath_sash_kick_1', 'bath_sash_glass_1'], w * 0.92, door_rect)},
                             SLIDE_FRAMES)
