"""玄関・番台 (entry) — a proper sento entrance, built from code.

  front (row 10)   石の土間: street door, mat, umbrella stand
  row 7 edge       上がり框: the step up, with a 沓脱石 in the middle
  rows 0-6         板の間: varnished boards
  back-left        下足箱 with wooden key plates, price board above
  back-right       番台: a raised wooden booth with counter, bell, ledger
  back-centre      藍ののれん → 縁側廊下

The keeper NPC is placed by the game at cell [8,2], beside the booth.
Run:  blender --background --python blender/entry.py -- [--preview]
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import clay  # noqa: E402
import props  # noqa: E402
from clay import blob, cyl, hexrgb, rbox, torus  # noqa: E402

PREVIEW = '--preview' in sys.argv
COLS, ROWS = 14, 11
WALL_H, DOOR_H = 5.8, 4.2
STEP_Y = 4.0           # 上がり框: rows 0-6 are raised, rows 7-10 are the earthen doma
RAISE = 0.14
BY0, BY1 = ROWS, ROWS + 0.3
DOOR_X0, DOOR_X1 = 6.0, 8.0
BG = '#d8735a'

scene = clay.reset_scene()
clay.setup_render(scene, samples=16 if PREVIEW else 96)
if PREVIEW:
    scene.render.resolution_percentage = 50
M = clay.palette()
M['doma_a'] = clay.clay('doma_a', hexrgb('#c9a07a'), rough=0.45, coat=0.25, bump=0.4, scale=5)
M['doma_b'] = clay.clay('doma_b', hexrgb('#a97c5c'), rough=0.45, coat=0.25, bump=0.4, scale=5)
M['ink'] = clay.clay('ink', hexrgb('#3a2a22'), bump=0.05)
SHOE_PLATE = clay.clay('key_plate', hexrgb('#efe0bc'), rough=0.5, bump=0.1)
blocking = []

# ---------------------------------------------------------------- floors
rbox('base', -0.1, -0.1, -0.3, COLS + 0.1, BY0 + 0.05, 0.0, M['grout'], r=0.03)
for c in range(COLS):          # doma: warm stone checker, the original's signature floor
    for r in range(7, ROWS):
        y0 = ROWS - r - 1
        m = M['doma_a'] if (c + r) % 2 == 0 else M['doma_b']
        rbox(f'doma_{c}_{r}', c + 0.04, y0 + 0.04, 0, c + 0.96, y0 + 0.96, 0.05 + clay.RNG.uniform(0, 0.015), m,
             r=0.05, wobble=0.006)
strip = 0.5                    # raised board floor, planks along x
for j in range(int((BY0 - STEP_Y) / strip)):
    y0 = STEP_Y + j * strip
    x, k = -clay.RNG.uniform(0, 2.0), 0
    while x < COLS:
        ln = clay.RNG.uniform(2.4, 4.8)
        x0, x1 = max(x, 0), min(x + ln, COLS)
        if x1 - x0 > 0.2:
            rbox(f'board_{j}_{k}', x0 + 0.02, y0 + 0.02, RAISE - 0.06, x1 - 0.02, y0 + strip - 0.02,
                 RAISE + clay.RNG.uniform(0, 0.01), M['plank'] if (j + k) % 2 else M['plank_b'], r=0.03, wobble=0.003)
        x += ln
        k += 1
rbox('agarikamachi', -0.05, STEP_Y - 0.2, 0, COLS + 0.05, STEP_Y + 0.05, RAISE + 0.03, M['wood_dark'], r=0.05)
rbox('kutsunugi', 5.6, STEP_Y - 0.85, 0, 8.4, STEP_Y - 0.25, 0.1, M['stone'], r=0.08, wobble=0.01)

# ---------------------------------------------------------------- walls + timber
rbox('back_l', -0.3, BY0, 0, DOOR_X0, BY1, WALL_H, M['plaster'], r=0.04)
rbox('back_r', DOOR_X1, BY0, 0, COLS + 0.3, BY1, WALL_H, M['plaster'], r=0.04)
rbox('back_top', DOOR_X0, BY0, DOOR_H, DOOR_X1, BY1, WALL_H, M['plaster'], r=0.04)
for x in (-0.15, DOOR_X0 - 0.15, DOOR_X1 + 0.15, COLS + 0.15):
    rbox(f'post_{x:.2f}', x - 0.18, BY0 - 0.1, 0, x + 0.18, BY0 + 0.05, WALL_H, M['wood'], r=0.06, wobble=0.005)
for z, t in ((DOOR_H, 0.22), (WALL_H - 0.16, 0.26), (RAISE, 0.16)):
    rbox(f'beam_{z}', -0.3, BY0 - 0.12, z, COLS + 0.3, BY0 + 0.03, z + t, M['wood'], r=0.06, wobble=0.005)
for side, x0, x1 in (('l', -0.3, 0.0), ('r', COLS, COLS + 0.3)):
    rbox(f'side_{side}', x0, -0.15, 0, x1, BY1, WALL_H, M['plaster'], r=0.04)
    xi, sgn = (x1, 1) if side == 'l' else (x0, -1)
    lo, hi = min(xi, xi + 0.12 * sgn), max(xi, xi + 0.12 * sgn)
    for y in (0.0, STEP_Y, 7.6, BY0 - 0.1):
        rbox(f'side_post_{side}_{y}', lo - 0.02, y - 0.17, 0, hi + 0.02, y + 0.17, WALL_H, M['wood'], r=0.06)
    for z, t in ((WALL_H - 0.16, 0.26), (DOOR_H, 0.2), (0.0, 0.16)):
        rbox(f'side_beam_{side}_{z}', lo, -0.15, z, hi, BY1, z + t, M['wood'], r=0.05)
# high lattice window on the left wall, warm daylight behind
for i in range(12):
    y = 5.0 + i * 0.3
    rbox(f'transom_{i}', 0.0, y - 0.05, 4.45, 0.1, y + 0.05, 5.35, M['wood_dark'], r=0.02)
rbox('transom_glow', -0.02, 4.85, 4.45, 0.01, 8.55, 5.35, M['lamp'], r=0.01)
clay.kawara_back('roof_back', -0.6, COLS + 0.6, BY0 + 0.15, WALL_H + 0.15, M['roof'])
clay.kawara_side('roof_l', -0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], -0.25)
clay.kawara_side('roof_r', COLS + 0.25, -0.2, BY0 + 0.2, WALL_H + 0.17, M['roof'], 0.25)

# ---------------------------------------------------------------- doorway to the 縁側 (noren + glimpse)
CD = BY1 + 3.2
rbox('corr_floor', DOOR_X0 - 0.2, BY1, 0, DOOR_X1 + 0.2, CD, RAISE + 0.02, M['plank'], r=0.03)
rbox('corr_back', DOOR_X0 - 0.4, CD, 0, DOOR_X1 + 0.4, CD + 0.2, DOOR_H + 0.4, M['plaster'], r=0.03)
for x0, x1 in ((DOOR_X0 - 0.4, DOOR_X0 - 0.2), (DOOR_X1 + 0.2, DOOR_X1 + 0.4)):
    rbox(f'corr_wall_{x0:.1f}', x0, BY1, 0, x1, CD, DOOR_H + 0.4, M['plaster'], r=0.03)
clay.lattice_door('corr_shoji', DOOR_X0 - 0.2, DOOR_X1 + 0.2, CD - 0.3, 3.0, M['wood'], M['paper_glow'], panels=2, bars=5)
clay.point_light('corr_light', (7, BY1 + 1.6, DOOR_H - 0.4), 260, color=(1, 0.7, 0.4), radius=0.6)
NZ = DOOR_H - 0.12
clay.noren('noren', DOOR_X0, DOOR_X1, BY0 - 0.25, NZ, 1.6, M['indigo'], M['wood_light'], M['paper'],
           label_mat=M['white'], panels=2, emblem='onsen')
# clock above the doorway
cx_, cz_ = 7.0, DOOR_H + 0.75
cyl('clock_face', cx_, BY0 - 0.08, -0.04, 0.04, 0.38, M['paper'], rot=(math.pi / 2, 0, 0)).location.z = cz_
torus('clock_rim', cx_, BY0 - 0.1, cz_, 0.4, 0.05, M['wood_dark'])
for ang, ln in ((0.5, 0.22), (2.2, 0.3)):
    hand = rbox(f'clock_hand_{ang}', cx_ - 0.018, BY0 - 0.16, cz_, cx_ + 0.018, BY0 - 0.13, cz_ + ln, M['ink'], r=0.01)
    hand.rotation_euler = (0, ang, 0)

# ---------------------------------------------------------------- 下足箱 (back-left), price board above
LX0, LX1, LY0, LY1, LH = 0.15, 3.85, 9.95, 10.95, 2.4
rbox('locker_body', LX0, LY0, RAISE, LX1, LY1, LH, M['wood'], r=0.06)
rbox('locker_plinth', LX0 + 0.05, LY0 - 0.02, RAISE, LX1 - 0.05, LY1, RAISE + 0.18, M['wood_dark'], r=0.04)
NC, NR = 5, 5
cw, ch = (LX1 - LX0 - 0.16) / NC, (LH - RAISE - 0.36) / NR
for i in range(NC):
    for j in range(NR):
        x0 = LX0 + 0.08 + i * cw
        z0 = RAISE + 0.26 + j * ch
        rbox(f'locker_door_{i}_{j}', x0 + 0.03, LY0 - 0.05, z0 + 0.03, x0 + cw - 0.03, LY0 + 0.02, z0 + ch - 0.03,
             M['wood_light'], r=0.025)
        rbox(f'locker_plate_{i}_{j}', x0 + cw * 0.3, LY0 - 0.08, z0 + ch * 0.45, x0 + cw * 0.7, LY0 - 0.04,
             z0 + ch * 0.85, SHOE_PLATE, r=0.015)
        blob(f'locker_key_{i}_{j}', x0 + cw * 0.5, LY0 - 0.08, z0 + ch * 0.3, 0.06, 0.03, 0.06, M['brass'])
blocking.append(('shoe-cubbies', LX0, LY0, LX1, LY1))
clay.sign('price', 2.0, BY0 - 0.02, 3.35, 2.6, 0.75, M['wood_dark'], '大人 五百円', M['paper'], size=0.36)
props.basket('locker_basket', 3.2, 10.45, z=LH, size=0.65)

# ---------------------------------------------------------------- 番台 (back-right, raised booth)
BX0, BX1, BYB0, BYB1 = 10.1, 13.95, 8.05, 10.95
PH, WALLH, TOP = 0.55, 1.55, 1.62           # platform, panel and counter heights
rbox('bandai_platform', BX0, BYB0, RAISE, BX1, BYB1, PH, M['wood_dark'], r=0.05)
rbox('bandai_front', BX0, BYB0, PH, BX1, BYB0 + 0.14, WALLH, M['wood'], r=0.05)
rbox('bandai_side', BX0, BYB0, PH, BX0 + 0.14, BYB1, WALLH, M['wood'], r=0.05)
for i in range(9):                            # vertical slats on the front panel
    x = BX0 + 0.25 + i * (BX1 - BX0 - 0.5) / 8
    rbox(f'bandai_slat_{i}', x - 0.04, BYB0 - 0.05, PH + 0.1, x + 0.04, BYB0 + 0.02, WALLH - 0.12, M['wood_dark'], r=0.02)
for i in range(5):
    y = BYB0 + 0.3 + i * (BYB1 - BYB0 - 0.6) / 4
    rbox(f'bandai_side_slat_{i}', BX0 - 0.05, y - 0.04, PH + 0.1, BX0 + 0.02, y + 0.04, WALLH - 0.12, M['wood_dark'], r=0.02)
rbox('bandai_counter', BX0 - 0.1, BYB0 - 0.18, WALLH, BX1 + 0.02, BYB0 + 0.5, TOP, M['wood_light'], r=0.04)
rbox('bandai_counter_side', BX0 - 0.1, BYB0 - 0.18, WALLH, BX0 + 0.45, BYB1, TOP, M['wood_light'], r=0.04)
for x in (BX0 + 0.08, BX1 - 0.08):            # corner posts, lintel and a hanging sign
    rbox(f'bandai_post_{x:.2f}', x - 0.09, BYB0 - 0.02, PH, x + 0.09, BYB0 + 0.16, 3.25, M['wood'], r=0.04)
rbox('bandai_lintel', BX0 - 0.05, BYB0 - 0.04, 3.15, BX1 + 0.05, BYB0 + 0.16, 3.35, M['wood'], r=0.05)
clay.sign('bandai_sign', (BX0 + BX1) / 2, BYB0 - 0.06, 2.85, 1.4, 0.5, M['wood_dark'], '番台', M['paper'], size=0.34)
blob('zabuton', 12.4, 9.6, PH + 0.06, 1.0, 0.9, 0.16, M['vermilion'])
BELL = (BX0 + 0.6, BYB0 + 0.12, TOP)
cyl('bell_base', BELL[0], BELL[1], TOP, TOP + 0.05, 0.17, M['wood_dark'])
blob('bell', BELL[0], BELL[1], TOP + 0.13, 0.28, 0.28, 0.28, M['brass'])
blob('bell_knob', BELL[0], BELL[1], TOP + 0.29, 0.07, 0.07, 0.07, M['brass'])
rbox('cash_tray', BX0 + 1.3, BYB0 - 0.05, TOP, BX0 + 2.0, BYB0 + 0.35, TOP + 0.08, M['wood_dark'], r=0.03)
for i in range(4):
    cyl(f'coin_{i}', BX0 + 1.45 + i * 0.13, BYB0 + 0.15, TOP + 0.08, TOP + 0.1, 0.05, M['brass'])
rbox('ledger', BX0 + 2.4, BYB0 - 0.02, TOP, BX0 + 3.3, BYB0 + 0.4, TOP + 0.04, M['paper'], r=0.02)
rbox('ledger_spine', BX0 + 2.83, BYB0 - 0.02, TOP + 0.03, BX0 + 2.87, BYB0 + 0.4, TOP + 0.06, M['wood_dark'], r=0.01)
clay.sign('fee_note', BX1 - 0.65, BYB0 - 0.03, 1.08, 0.5, 0.75, M['paper'], 'ゆ', M['vermilion'], size=0.36)
clay.point_light('bandai_lamp', (12.0, 9.2, 2.6), 90, color=(1, 0.7, 0.4), radius=0.4)
blocking.append(('reception-desk', BX0, BYB0, COLS, BYB1))

# ---------------------------------------------------------------- lanterns, plant, bench, umbrellas, mats
clay.lantern('lantern_l', 4.9, BY0 - 0.02, 3.4, M['wood_dark'], M['lamp'])
clay.lantern('lantern_r', 9.25, BY0 - 0.02, 3.4, M['wood_dark'], M['lamp'])
props.plant('plant', 9.5, 10.45, z=RAISE, size=0.95)
blocking.append(('plant', 9.05, 10.0, 9.95, 10.95))
props.mat('genkan_mat', 7.0, 1.0, w=2.6, d=0.8)
props.mat('noren_mat', 7.0, BY0 - 0.5, w=1.8, d=0.55)
cyl('umbrella_pot', 0.65, 3.3, 0.0, 0.55, 0.24, M['celadon'])
for i, (dx, tilt, col) in enumerate(((-0.06, 0.12, 'indigo'), (0.07, -0.1, 'vermilion'), (0.0, 0.03, 'moss_cloth'))):
    u = cyl(f'umbrella_{i}', 0.65 + dx, 3.3, 0.2, 1.25, 0.07, M[col], r_top=0.03)
    u.rotation_euler = (tilt, -tilt, 0)
    cyl(f'umbrella_handle_{i}', 0.65 + dx, 3.3, 1.2, 1.38, 0.025, M['wood_dark']).rotation_euler = (tilt, -tilt, 0)
blocking.append(('umbrellas', 0.3, 2.95, 1.0, 3.65))

# ---------------------------------------------------------------- front: low walls either side of the street door
FRONT_H = 0.8
for side, (x0, x1) in (('l', (-0.3, 4.6)), ('r', (9.4, COLS + 0.3))):
    clay.front_rail(f'front_{side}', x0, x1, FRONT_H, M['plaster'], M['wood'], M['stone'], y=-0.3)
    blocking.append((f'front-{side}', max(x0, 0), 0, min(x1, COLS), 0.15))

# ---------------------------------------------------------------- light + camera (level: nothing leans)
clay.sun('key', (math.radians(50), math.radians(-18), math.radians(-38)), 3.6, angle=8)
clay.area_light('fill', (7, 1, 9), (math.radians(25), 0, 0), 14, 260, color=(1, 0.86, 0.72))
clay.area_light('rim', (7, ROWS + 1, 7), (math.radians(-35), 0, 0), 9, 220, color=(1, 0.8, 0.6))
GZ = RAISE / 2   # the walk plane sits between doma and boards
TARGET = [[0.185, 0.505], [0.815, 0.505], [0.955, 0.915], [0.045, 0.915]]
cam = clay.camera_level(scene, [(0, ROWS, GZ), (COLS, ROWS, GZ), (COLS, 0, GZ), (0, 0, GZ)], TARGET,
                        dict(cx=COLS / 2, cy=-20.0, cz=10.0, lens=45, shift=-0.25))

# ---------------------------------------------------------------- map JSON
proj = [clay.to_screen(scene, cam, p) for p in ((0, ROWS, GZ), (COLS, ROWS, GZ), (COLS, 0, GZ), (0, 0, GZ))]
blocked = [{'id': oid, 'rect': clay.cells_of(ROWS, COLS, *fp)} for oid, *fp in blocking]
for oid, x0, y0, x1, y1 in list(blocking):
    if oid.startswith('front-'):
        rows = clay.cutaway_rows(scene, cam, ROWS, (x0 + x1) / 2, ((x0 + x1) / 2, 0.15, FRONT_H + 0.14))
        c0, c1 = math.floor(x0 + 0.05), math.ceil(x1 - 0.05)
        if rows and min(rows) < ROWS - 1:
            blocked.append({'id': f'{oid}-cutaway', 'rect': [c0, min(rows), c1 - c0, ROWS - min(rows)]})

src = clay.source_map('entry')
notes = {
    'shoe-shelf': ('下足箱', '木札の鍵がついた下足箱。札の番号を覚えておこう。'),
    'counter': ('番台', '一段高い木の番台。真鍮の呼び鈴と帳面、小銭の盆。'),
}
where = {'entry': [7, 10], 'shoe-shelf': [2, 2], 'counter': [9, 2], 'noren': [7, 0]}
spots = []
for sp in src['spots']:
    sp = dict(sp, at=where.get(sp['id'], sp['at']))
    if sp['id'] in notes:
        sp['label'], sp['note'] = notes[sp['id']]
    spots.append(sp)
data = {
    'schemaVersion': 1, 'id': 'entry', 'title': src['title'],
    'description': '石の土間で靴を脱いで、下足箱へ。番台に声をかけたら、藍ののれんの先の縁側へ。',
    'cols': COLS, 'rows': ROWS, 'spawn': [7, 10], 'projection': proj, 'blocked': blocked,
    'spots': spots, 'water': [],
}
bell = clay.to_screen(scene, cam, (BELL[0], BELL[1], TOP + 0.4))
meta = {
    'openings': {
        'noren': clay.screen_box(scene, cam, [(DOOR_X0 + 0.1, BY0, GZ), (DOOR_X1 - 0.1, BY0, NZ - 1.6)]),
        'entry': clay.screen_box(scene, cam, [(5, 0, 0), (9, 1, 0)]),
    },
    'anchors': {'entryBell': [round(bell[0] * 1440), round(bell[1] * 811)]},
}
print('PROJECTION', proj)
print('BLOCKED', blocked)
clay.write_outputs('entry', 'entry', scene, data, meta, BG, PREVIEW)
