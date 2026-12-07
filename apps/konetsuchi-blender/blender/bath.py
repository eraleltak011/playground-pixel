"""大浴場 (bath) — clay diorama built entirely from code.

Back wall: a long garden window, with a glass sliding door in the middle that leads out
to the 露天風呂 (you can see its rocks through the glass). Left: the big blue-glazed tub
fed by a stone spout. Back right: a small jade 薬湯. Right wall: wash stations with
mirrors, taps, stools and buckets. Front: the way back to the hallway.

Run:  blender --background --python blender/bath.py -- [--preview]
Writes art/bath.webp, maps/bath-walk.json, door frames for the 露天 door, and meta
(water jet, cold tap, light notes, caustics) that the game reads from blender-art.js.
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
D = ROWS                      # one row = one unit here
WALL_H, DOOR_H = 5.2, 3.9
BG = '#d8735a'
BY0, BY1 = D, D + 0.3
WIN_Z0, WIN_Z1 = 1.4, 4.15     # garden window band
DOOR_X = (7.55, 9.45)          # glass door to the 露天 (spot [8,0])
SLIDE_FRAMES = [0.0, 0.25, 0.5, 0.75, 1.0]

scene = clay.reset_scene()
clay.setup_render(scene, samples=16 if PREVIEW else 96)
if PREVIEW:
    scene.render.resolution_percentage = 50
M = clay.palette()
P = props.mats()
C = lambda name, h, **kw: clay.clay(name, clay.hexrgb(h), **kw)  # noqa: E731
M.update({
    'floor_a': C('bath_floor_a', '#d9c9ae', rough=0.25, coat=0.7, bump=0.3, scale=5),
    'floor_b': C('bath_floor_b', '#c8b494', rough=0.25, coat=0.7, bump=0.3, scale=5),
    'floor_grout': C('bath_grout', '#94806a', rough=0.8, bump=0.2),
    'tile_w': C('wall_tile', '#eef0ea', rough=0.18, coat=0.9, bump=0.12, scale=6),
    'blue_tile': C('blue_tile', '#5fa3b3', rough=0.15, coat=1.0, bump=0.35, scale=7),
    'blue_rim': C('blue_rim', '#78b8c2', rough=0.15, coat=1.0, bump=0.4, scale=5),
    'jade': C('jade_tile', '#7fae8c', rough=0.15, coat=1.0, bump=0.4, scale=6),
    'hot': C('hot_water', '#6fc3c8', rough=0.03, coat=1.0, bump=0.05, sss=0.0),
    'herb': C('herb_water', '#a9c98a', rough=0.03, coat=1.0, bump=0.05, sss=0.0),
    'mirror': C('mirror', '#c9dde0', rough=0.03, metallic=0.9, bump=0.0),
    'chrome': C('chrome', '#d8dcdc', rough=0.12, metallic=1.0, bump=0.0),
    'stool': C('stool', '#e8c77e', rough=0.35, coat=0.5, bump=0.2),
    'pine': C('pine', '#4f7a3a', bump=0.6, scale=10, sss=0.1),
    'pine_b': C('pine_b', '#6a9444', bump=0.6, scale=10, sss=0.1),
    'trunk': C('trunk', '#7a5238', bump=0.8, scale=8),
    'rock': C('rock', '#8f8a84', rough=0.6, bump=0.8, scale=3),
    'rock_wet': C('rock_wet', '#6f6a66', rough=0.2, coat=0.8, bump=0.8, scale=3),
    'bamboo': C('bamboo', '#c9b36a', rough=0.5, coat=0.3, bump=0.3),
    'sky': clay.clay('bath_sky', clay.hexrgb('#ffe6b8'), emit=clay.hexrgb('#ffcf87'), emit_strength=1.6),
    'bottle_a': C('bottle_a', '#f2efe4', rough=0.2, coat=0.8), 'bottle_b': C('bottle_b', '#8fb36a', rough=0.2, coat=0.8),
})
blocking = []

# ---------------------------------------------------------------- floor: big rounded stone tiles, wet sheen
rbox('floor_base', -0.1, -0.1, -0.25, COLS + 0.1, D + 0.05, 0.0, M['floor_grout'], r=0.03)
for j in range(int(D / 0.92) + 1):
    off = 0.46 if j % 2 else 0.0
    for i in range(-1, int(COLS / 0.92) + 1):
        x0, y0 = i * 0.92 + off, j * 0.92
        a, b = max(x0 + 0.05, 0.02), min(x0 + 0.87, COLS - 0.02)
        c, d = y0 + 0.05, min(y0 + 0.87, D - 0.02)
        if b - a > 0.15 and d - c > 0.15:
            rbox(f'ftile_{j}_{i}', a, c, 0, b, d, 0.06 + clay.RNG.uniform(0, 0.012),
                 M['floor_a'] if (i + j) % 3 else M['floor_b'], r=0.06, wobble=0.006)

# ---------------------------------------------------------------- walls: tiled wainscot, plaster, timber
def tiled_wall_y(name, x0, x1, y0, y1):
    rbox(f'{name}_plaster', x0, y0, 0, x1, y1, WALL_H, M['plaster'], r=0.04)
    face = x1 + 0.01 if x0 < 1 else x0 - 0.07
    n, h = int((y1 - y0) / 0.5), 0.42
    for i in range(n):
        for k in range(int(2.1 / h)):
            yy = y0 + i * (y1 - y0) / n
            rbox(f'{name}_tile_{i}_{k}', face, yy + 0.03, 0.05 + k * h, face + 0.06, yy + (y1 - y0) / n - 0.03,
                 0.05 + (k + 1) * h - 0.04, M['tile_w'], r=0.02)


tiled_wall_y('left', -0.3, 0.0, -0.15, BY1)
tiled_wall_y('right', COLS, COLS + 0.3, -0.15, BY1)
# back wall: low tiled sill, window band, plaster above
rbox('back_low', -0.3, BY0, 0, COLS + 0.3, BY1, WIN_Z0, M['tile_w'], r=0.04)
rbox('back_high', -0.3, BY0, WIN_Z1, COLS + 0.3, BY1, WALL_H, M['plaster'], r=0.04)
for x0, x1 in ((-0.3, 0.4), (COLS - 0.4, COLS + 0.3)):
    rbox(f'back_side_{x0}', x0, BY0, WIN_Z0, x1, BY1, WIN_Z1, M['plaster'], r=0.04)
for x in (0.4, 3.2, 5.6, DOOR_X[0] - 0.12, DOOR_X[1] + 0.12, 11.3, COLS - 0.4):          # mullions
    rbox(f'mullion_{x:.2f}', x - 0.13, BY0 - 0.08, WIN_Z0 if not (DOOR_X[0] - 0.2 < x < DOOR_X[1] + 0.2) else 0,
         x + 0.13, BY1, WIN_Z1, M['wood'], r=0.05, wobble=0.004)
for z, t in ((WIN_Z0 - 0.12, 0.18), (WIN_Z1, 0.22), (WALL_H - 0.18, 0.26)):
    rbox(f'rail_{z:.2f}', -0.3, BY0 - 0.12, z, COLS + 0.3, BY0 + 0.05, z + t, M['wood'], r=0.06, wobble=0.004)
for side, xi in (('l', 0.0), ('r', COLS)):
    for y in (-0.05, D * 0.5, BY0 - 0.1):
        rbox(f'side_post_{side}_{y:.1f}', xi - 0.16, y - 0.16, 0, xi + 0.16, y + 0.16, WALL_H, M['wood'], r=0.06)
    for z, t in ((2.2, 0.16), (WALL_H - 0.16, 0.26)):
        rbox(f'side_beam_{side}_{z}', xi - 0.14, -0.15, z, xi + 0.14, BY1, z + t, M['wood'], r=0.05)

# cut the door opening out of the low tiled sill
clay.bpy.data.objects.remove(clay.bpy.data.objects['back_low'])
for x0, x1 in ((-0.3, DOOR_X[0]), (DOOR_X[1], COLS + 0.3)):
    rbox(f'back_low_{x0}', x0, BY0, 0, x1, BY1, WIN_Z0, M['tile_w'], r=0.04)
rbox('door_head', DOOR_X[0], BY0, DOOR_H, DOOR_X[1], BY1, WIN_Z1, M['plaster'], r=0.03)
rbox('door_sill', DOOR_X[0], BY0 - 0.05, 0, DOOR_X[1], BY1 + 0.05, 0.09, M['wood_dark'], r=0.03)

# window glass (fixed panes) and the sliding glass door to the 露天
for k, (x0, x1) in enumerate(((0.53, 3.07), (3.33, 5.47), (5.73, DOOR_X[0] - 0.25), (DOOR_X[1] + 0.25, 11.17),
                              (11.43, COLS - 0.53))):
    rbox(f'pane_{k}', x0, BY0 + 0.12, WIN_Z0, x1, BY0 + 0.14, WIN_Z1, clay.glass(), r=0.005)
clay.sash('roten_sash', DOOR_X[0], DOOR_X[1], BY0 + 0.05, DOOR_H, M['wood_light'], kick=0.6)
clay.sign('roten_sign', (DOOR_X[0] + DOOR_X[1]) / 2, BY0 - 0.14, DOOR_H + 0.35, 1.4, 0.42, M['wood_dark'],
          '露天風呂', M['paper'], size=0.26)

# ---------------------------------------------------------------- garden + 露天 beyond the glass
GY = BY1 + 0.1
rbox('garden_ground', -0.5, GY, -0.2, COLS + 0.5, GY + 4.5, 0.04, M['moss'], r=0.04)
rbox('garden_sky', -1.0, GY + 4.5, 0, COLS + 1.0, GY + 4.6, WALL_H - 0.4, M['sky'], r=0.02)
for i in range(int((COLS + 1) / 0.24)):                       # bamboo fence
    cyl(f'fence_{i}', -0.5 + i * 0.24, GY + 3.9, 0, 3.0 + 0.15 * math.sin(i * 1.7), 0.09, M['bamboo'], verts=10)
for z in (1.0, 2.2):
    rbox(f'fence_rail_{z}', -0.5, GY + 3.75, z, COLS + 0.5, GY + 3.8, z + 0.08, M['trunk'], r=0.03)
# outdoor rock pool, centred on the door so you see it through the glass
RX, RY = 8.5, GY + 1.7
cyl('roten_water', RX, RY, -0.1, 0.18, 1.4, M['hot'], verts=40).scale = (1.25, 0.6, 1)
for i in range(18):
    a = i / 18 * math.tau
    blob(f'roten_rock_{i}', RX + 1.85 * math.cos(a), RY + 0.95 * math.sin(a), 0.22,
         0.75 + 0.2 * math.sin(i * 2.3), 0.55, 0.5, M['rock_wet'] if i % 3 else M['rock'], rot=(0, 0, a))
for i, (dx, dy) in enumerate(((-0.4, -1.3), (0.3, -1.0))):    # stepping stones from the door
    blob(f'roten_step_{i}', RX + dx, GY + 0.35 + i * 0.4, 0.06, 0.6, 0.42, 0.1, M['rock'])
blob('roten_big_rock', RX + 2.3, RY + 0.6, 0.6, 1.3, 0.9, 1.3, M['rock'])
# pine (left) and stone lantern, flowering tree (far left)
cyl('pine_trunk', 4.2, GY + 2.6, 0, 2.6, 0.16, M['trunk'], verts=10, r_top=0.1)
for i, (dx, dz, s) in enumerate(((-0.9, 2.5, 1.0), (0.6, 2.9, 0.9), (-0.2, 3.4, 0.8), (1.2, 2.2, 0.7), (-1.5, 2.0, 0.7))):
    for k in range(7):                                         # each pad is a cluster of needle tufts
        a = k * 0.9
        blob(f'pine_pad_{i}_{k}', 4.2 + dx + 0.45 * s * math.cos(a), GY + 2.5 + 0.25 * math.sin(a),
             dz + 0.08 * math.sin(a * 2), 0.6 * s, 0.5 * s, 0.38 * s, M['pine'] if (i + k) % 2 else M['pine_b'])
lx, ly = 6.2, GY + 2.2
cyl('slantern_base', lx, ly, 0.0, 0.3, 0.35, M['rock'], verts=8)
cyl('slantern_pole', lx, ly, 0.3, 1.0, 0.11, M['rock'], verts=8)
rbox('slantern_box', lx - 0.28, ly - 0.28, 1.0, lx + 0.28, ly + 0.28, 1.5, M['rock'], r=0.05)
rbox('slantern_fire', lx - 0.17, ly - 0.3, 1.08, lx + 0.17, ly + 0.2, 1.42, M['lamp'], r=0.03)
cyl('slantern_roof', lx, ly, 1.5, 1.78, 0.52, M['rock'], verts=8, r_top=0.08)
cyl('sakura_trunk', 1.4, GY + 2.8, 0, 2.4, 0.12, M['trunk'], verts=10, r_top=0.07)
for i in range(30):
    a = i * 2.39
    rr = 0.3 + (i % 5) * 0.16
    blob(f'sakura_{i}', 1.4 + 0.9 * rr * math.cos(a), GY + 2.6 + 0.4 * math.sin(a), 2.6 + 0.6 * math.sin(a * 1.3),
         0.6, 0.5, 0.45, M['pink'] if i % 3 else M['blossom_white'])
for i in range(7):
    blob(f'shrub_{i}', 10.6 + i * 0.5, GY + 3.2 - 0.2 * (i % 2), 0.35, 0.8, 0.6, 0.6, M['moss'] if i % 2 else M['pine_b'])
blob('garden_rock_l', 2.6, GY + 1.2, 0.3, 1.0, 0.7, 0.7, M['rock'])
clay.point_light('garden_sun', (7, GY + 2.0, 4.5), 500, color=(1, 0.88, 0.64), radius=2.0)

# ---------------------------------------------------------------- big tub (left), stone spout on the left wall
TX0, TX1, TY0, TY1 = 0.45, 5.85, 6.6, BY0 - 0.05
RIM_H, RIM_W = 0.75, 0.38
for name, a, b, c, d in (('front', TX0, TX1, TY0, TY0 + RIM_W), ('right', TX1 - RIM_W, TX1, TY0, TY1),
                         ('back', TX0, TX1, TY1 - RIM_W, TY1), ('left', TX0, TX0 + RIM_W, TY0, TY1)):
    rbox(f'tub_{name}', a, c, 0, b, d, RIM_H - 0.08, M['blue_tile'], r=0.06)
    n = max(1, int(max(b - a, d - c) / 0.55))
    for i in range(n):
        if b - a > d - c:
            rbox(f'tub_cap_{name}_{i}', a + i * (b - a) / n + 0.02, c - 0.03, RIM_H - 0.1, a + (i + 1) * (b - a) / n - 0.02,
                 d + 0.03, RIM_H, M['blue_rim'], r=0.05, wobble=0.006)
        else:
            rbox(f'tub_cap_{name}_{i}', a - 0.03, c + i * (d - c) / n + 0.02, RIM_H - 0.1, b + 0.03,
                 c + (i + 1) * (d - c) / n - 0.02, RIM_H, M['blue_rim'], r=0.05, wobble=0.006)
for i in range(int((TX1 - TX0) / 0.5)):                         # front face tiles
    for k in range(2):
        rbox(f'tub_face_{i}_{k}', TX0 + 0.04 + i * 0.5, TY0 - 0.04, 0.05 + k * 0.32, TX0 + i * 0.5 + 0.47, TY0,
             0.33 + k * 0.32, M['blue_tile'] if (i + k) % 2 else M['blue_rim'], r=0.02)
WATER_Z = RIM_H - 0.16
rbox('tub_water', TX0 + RIM_W - 0.02, TY0 + RIM_W - 0.02, 0.05, TX1 - RIM_W + 0.02, TY1 - RIM_W + 0.02, WATER_Z,
     M['hot'], r=0.03)
blocking.append(('large-tub', TX0, TY0, TX1, TY1))
SP = (TX0 + 0.05, 9.4, 1.6)                                    # spout mouth
rbox('spout_block', -0.05, SP[1] - 0.6, 0.0, TX0 + 0.25, SP[1] + 0.6, 2.2, M['rock'], r=0.15, wobble=0.012)
blob('spout_cap', TX0 + 0.05, SP[1], 2.25, 0.9, 1.4, 0.45, M['rock'])
rbox('spout_lip', TX0 - 0.1, SP[1] - 0.25, SP[2] - 0.14, TX0 + 0.6, SP[1] + 0.25, SP[2], M['rock'], r=0.06)
rbox('spout_groove', TX0 + 0.05, SP[1] - 0.14, SP[2] - 0.04, TX0 + 0.6, SP[1] + 0.14, SP[2] + 0.01, M['hot'], r=0.03)
SPOUT_MOUTH = (TX0 + 0.6, SP[1], SP[2] - 0.05)
IMPACT = (TX0 + 1.25, SP[1], WATER_Z)

# ---------------------------------------------------------------- small jade 薬湯 (back right)
JX0, JX1, JY0, JY1 = 10.05, 13.2, 8.9, BY0 - 0.05
for name, a, b, c, d in (('front', JX0, JX1, JY0, JY0 + 0.32), ('left', JX0, JX0 + 0.32, JY0, JY1),
                         ('right', JX1 - 0.32, JX1, JY0, JY1), ('back', JX0, JX1, JY1 - 0.32, JY1)):
    rbox(f'jade_{name}', a, c, 0, b, d, 0.62, M['jade'], r=0.07, wobble=0.006)
rbox('jade_water', JX0 + 0.3, JY0 + 0.3, 0.05, JX1 - 0.3, JY1 - 0.3, 0.5, M['herb'], r=0.03)
for i in range(3):
    blob(f'yuzu_{i}', JX0 + 0.9 + i * 0.7, JY0 + 0.9 + 0.2 * (i % 2), 0.53, 0.2, 0.2, 0.16, M['maple_b'])
rbox('jade_sign', JX1 - 1.2, BY0 - 0.12, 1.0, JX1 - 0.2, BY0 - 0.06, 1.4, M['wood_dark'], r=0.03)
clay.text('jade_sign_t', '薬湯', JX1 - 0.7, BY0 - 0.14, 1.2, 0.22, M['paper'])
props.plant('jade_plant', JX1 + 0.35, BY0 - 0.45, size=0.8)
blocking.append(('small-tub', JX0, JY0, COLS, BY0))

# ---------------------------------------------------------------- wash stations (right wall)
WX = COLS - 0.05
rbox('wash_counter', WX - 0.75, 1.0, 0, WX, 8.0, 0.55, M['tile_w'], r=0.05)
rbox('wash_counter_top', WX - 0.8, 0.95, 0.55, WX, 8.05, 0.65, M['blue_rim'], r=0.04)
for k, y in enumerate((1.75, 3.25, 4.75, 6.25)):
    rbox(f'mirror_frame_{k}', WX - 0.06, y - 0.48, 1.25, WX, y + 0.48, 2.45, M['wood'], r=0.04)
    rbox(f'mirror_{k}', WX - 0.09, y - 0.4, 1.33, WX - 0.04, y + 0.4, 2.37, M['mirror'], r=0.02)
    for s, mat in ((-0.2, M['vermilion']), (0.2, M['indigo'])):          # hot / cold taps
        cyl(f'tap_{k}_{s}', WX - 0.25, y + s, 0.62, 0.95, 0.04, M['chrome'], verts=12)
        cyl(f'tap_knob_{k}_{s}', WX - 0.25, y + s, 0.95, 1.0, 0.09, mat, verts=12)
    rbox(f'spigot_{k}', WX - 0.68, y - 0.035, 1.0, WX - 0.2, y + 0.035, 1.07, M['chrome'], r=0.03)
    cyl(f'spigot_tip_{k}', WX - 0.66, y, 0.94, 1.02, 0.04, M['chrome'], verts=12)
    for i, mat in enumerate((M['bottle_a'], M['bottle_b'])):
        cyl(f'bottle_{k}_{i}', WX - 0.5 + i * 0.0, y + 0.42 - i * 0.14, 0.65, 0.98, 0.06, mat, verts=14, r_top=0.045)
    sx = WX - 1.35                                                         # stool + bucket in front
    rbox(f'stool_{k}', sx - 0.28, y - 0.25, 0.32, sx + 0.28, y + 0.25, 0.42, M['stool'], r=0.06)
    for dx in (-0.2, 0.2):
        rbox(f'stool_leg_{k}_{dx}', sx + dx - 0.05, y - 0.22, 0, sx + dx + 0.05, y + 0.22, 0.33, M['stool'], r=0.03)
    cyl(f'bucket_{k}', WX - 0.62, y, 0.65, 0.85, 0.19, M['stool'], verts=24, r_top=0.22)
COLD_TAP = (WX - 0.66, 4.75, 0.94)
COLD_BUCKET = (WX - 0.62, 4.75, 0.8)
blocking.append(('wash-row', 12.0, 1.0, COLS, 8.0))


def side_lantern(name, wall_x, y, z, sgn):
    """Wall lantern on a side wall; sgn=+1 on the left wall (faces +x), -1 on the right."""
    x0, x1 = sorted((wall_x, wall_x + 0.32 * sgn))
    rbox(name, x0, y - 0.25, z - 0.32, x1, y + 0.25, z + 0.32, M['wood_dark'], r=0.05)
    g0, g1 = sorted((wall_x + 0.03 * sgn, wall_x + 0.34 * sgn))
    rbox(f'{name}_glow', g0, y - 0.19, z - 0.25, g1, y + 0.19, z + 0.25, M['lamp'], r=0.04)
    clay.point_light(f'{name}_light', (wall_x + 0.6 * sgn, y, z), 90, color=(1, 0.66, 0.34), radius=0.45)


for i in range(4):                                                         # lanterns over the wash row
    side_lantern(f'wlantern_{i}', COLS, 1.0 + i * 2.1 + 0.0, 3.5, -1)
for i, y in enumerate((3.0, 5.4)):
    side_lantern(f'llantern_{i}', 0.0, y, 3.5, 1)

# ---------------------------------------------------------------- towel shelf + buckets (front left)
rbox('towel_shelf', 0.1, 0.25, 0.45, 2.9, 1.75, 0.55, M['wood_light'], r=0.04)
for x in (0.25, 2.75):
    rbox(f'towel_shelf_leg_{x}', x - 0.08, 0.35, 0, x + 0.08, 1.65, 0.45, M['wood'], r=0.03)
props.basket('towel_basket', 0.95, 1.0, z=0.55, size=0.9)
blob('flower_vase', 2.3, 1.0, 0.8, 0.45, 0.45, 0.55, P['glaze'])
for i in range(5):
    blob(f'flower_{i}', 2.3 + 0.18 * math.cos(i * 1.3), 1.0 + 0.1 * math.sin(i), 1.25 + 0.12 * (i % 3), 0.18, 0.18, 0.16, M['pink'])
for i, (x, y, z) in enumerate(((3.6, 0.9, 0.0), (4.15, 0.9, 0.0), (3.88, 0.9, 0.3))):  # stacked buckets
    cyl(f'stack_bucket_{i}', x, y, z, z + 0.3, 0.24, M['stool'], verts=24, r_top=0.27)
blocking.append(('towel-shelf', 0.05, 0.2, 2.95, 1.8))
blocking.append(('buckets', 3.3, 0.6, 4.45, 1.2))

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
props.mat('exit_mat', 7.5, 0.6, w=2.4, d=0.8)

# ---------------------------------------------------------------- lights + camera
clay.sun('key', (math.radians(50), math.radians(-12), math.radians(-25)), 3.8, angle=8)
clay.area_light('fill', (7, 0, 8), (math.radians(25), 0, 0), 14, 300, color=(1, 0.88, 0.76))
clay.area_light('rim', (7, D + 1, 6), (math.radians(-35), 0, 0), 12, 200, color=(1, 0.85, 0.65))
clay.point_light('tub_glow', (3.2, 8.5, 2.2), 120, color=(0.75, 1, 0.95), radius=1.0)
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


def pool(pid, x0, y0, x1, y1, z, near):
    edge = [S((x0, y1, z)), S((x1, y1, z)), S((x1, y0, z)), S((x0, y0, z))]
    return {'id': pid, 'center': S(((x0 + x1) / 2, (y0 + y1) / 2, z)), 'edge': edge, 'near': near}


water = [pool('large', TX0 + RIM_W, TY0 + RIM_W, TX1 - RIM_W, TY1 - RIM_W, WATER_Z, [6, 4]),
         pool('small', JX0 + 0.3, JY0 + 0.3, JX1 - 0.3, JY1 - 0.3, 0.5, [9, 2])]
m0, imp = SPOUT_MOUTH, IMPACT
stream = [clay.px(scene, cam, m0), clay.px(scene, cam, (m0[0] + 0.35, m0[1], m0[2] + 0.02)),
          clay.px(scene, cam, (imp[0] - 0.15, imp[1], imp[2] + 0.45)), clay.px(scene, cam, imp)]
cold = [clay.px(scene, cam, COLD_TAP), clay.px(scene, cam, (COLD_TAP[0] - 0.01, COLD_TAP[1], 0.9)),
        clay.px(scene, cam, (COLD_BUCKET[0], COLD_BUCKET[1], 0.85)), clay.px(scene, cam, COLD_BUCKET)]
lamp_pts = [S((COLS - 0.4, 1.0 + i * 2.1, 3.5)) for i in range(4)] + [S((0.4, y, 3.5)) for y in (3.0, 5.4)]
light = {
    'window': clay.screen_box(scene, cam, [(0.4, BY0, WIN_Z0), (COLS - 0.4, BY0, WIN_Z1)]),
    'lights': [[p[0], p[1], 0.05] for p in lamp_pts],
    'reflections': [S((3.2, 4.5, 0)) + [0.22], S((9.5, 4.0, 0)) + [0.24]],
}
caustics = [S((TX1 + 0.05, TY1, RIM_H)), S((TX1 + 0.6, TY1, 0.05)), S((TX1 + 0.6, TY0 - 0.4, 0.05)),
            S((TX0, TY0 - 0.5, 0.05)), S((TX0, TY0, RIM_H)), S((TX1, TY0, RIM_H))]


def hull(pts):
    pts = sorted(set(map(tuple, pts)))
    def half(seq):
        out = []
        for p in seq:
            while len(out) >= 2 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out
    lo, hi = half(pts), half(pts[::-1])
    return [list(p) for p in lo[:-1] + hi[:-1]]


def footprint(fid, x0, y0, x1, y1, z1, pad=0.012):
    """Screen outline of a box from the floor to its rim, so the hero never stands 'in' it."""
    pts = [S((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (0, z1)]
    return {'id': fid, 'pad': pad, 'points': hull(pts)}


footprints = [footprint('blue-bath-rim', TX0, TY0, TX1, TY1, RIM_H), footprint('jade-bath-rim', JX0, JY0, JX1, JY1, 0.62)]
door_rect = clay.px_rect(scene, cam, [(DOOR_X[0] - 0.1, BY0, 0), (DOOR_X[1] + 0.1, BY0, DOOR_H + 0.1)])
openings = {
    'entry': clay.screen_box(scene, cam, [(FRONT_OPEN[0] + 0.1, -0.3, 0), (FRONT_OPEN[1] - 0.1, -0.3, 1.3)]),
    'window': clay.screen_box(scene, cam, [(DOOR_X[0] + 0.1, BY0, 0), (DOOR_X[1] - 0.1, BY0, DOOR_H - 0.2)]),
}

src = clay.source_map('bath-walk')
notes = {
    'large': ('青釉の主浴槽', '石の湯口から、たっぷりの湯が落ちる。縁のタイルがつるりと光る。'),
    'window': ('露天風呂への戸', 'ガラス戸の向こうに、岩の露天風呂と松。'),
    'small': ('薬湯', '翡翠色のタイルの小さな湯船。柚子がぷかりと浮いている。'),
    'wash': ('洗い場', '鏡と赤青の蛇口、黄色い腰掛けと湯桶が並ぶ洗い場。'),
    'scale-stool': ('腰掛けの足元', '黄色い腰掛けの高さを、立ったまま見比べる。'),
    'entry': ('出入口', '縁側廊下へ戻る。足ふきマットが敷いてある。'),
}
spots = []
for sp in src['spots']:
    sp = dict(sp)
    if sp['id'] in notes:
        sp['label'], sp['note'] = notes[sp['id']]
    if sp['id'] in openings:
        sp['hit'] = openings[sp['id']]
    spots.append(sp)
data = {
    'schemaVersion': 1, 'id': 'bath', 'title': src['title'],
    'description': '庭窓の大浴場。青釉の主浴槽、翡翠色の薬湯、洗い場、露天風呂へのガラス戸。',
    'cols': COLS, 'rows': ROWS, 'spawn': [7, 8], 'projection': proj, 'blocked': blocked,
    'spots': spots, 'water': water, 'footprints': footprints, 'outlet': clay.px(scene, cam, imp),
}
meta = {
    'room': 'bath', 'openings': openings, 'anchors': {},
    'doors': {'bath': {'window': {'rect': door_rect, 'frames': len(SLIDE_FRAMES)}}},
    'flows': {'pool': 'large', 'stream': stream, 'wide': [11, 17], 'dir': [1, 0.35], 'distance': 150},
    'cold': cold, 'light': light, 'caustics': caustics,
}
print('PROJECTION', proj)
print('BLOCKED', blocked)
print('META', meta)
clay.write_outputs('bath-walk', 'bath', scene, data, meta, BG, PREVIEW)
if not PREVIEW:
    w = (DOOR_X[1] - DOOR_X[0]) / 2
    clay.render_slide_frames(scene, 'bath', BG, {'window': (['roten_sash_frame_1_', 'roten_sash_kick_1', 'roten_sash_glass_1'],
                                                            w * 0.92, door_rect)}, SLIDE_FRAMES,
                             first=os.path.join(clay.DEMO, 'out', 'bath-walk.png'))
