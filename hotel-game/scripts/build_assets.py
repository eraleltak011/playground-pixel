#!/usr/bin/env python3
"""Offline image pipeline: cutout -> nearest resize -> atlas -> room textures.

Uses Python's standard library only. It processes authored/generated source art;
there is no network/API key and it does not replace furniture with primitives.
"""
from pathlib import Path
import argparse
import hashlib
import json
import math
import random
from pixels import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public/assets'
SOURCE = ROOT / 'assets/source/japanese-hotel-materials-v2.png'
NAMES = ['reception', 'sofa', 'chair', 'table', 'palm', 'lamp', 'cart', 'piano', 'elevator', 'window', 'bookshelf', 'chandelier', 'guest', 'guestWalk', 'bellhop', 'bellhopWalk']
SPEC = json.loads((ROOT / 'assets/spec.json').read_text())


def sprite_bounds(source, x0, y0, x1, y1):
    # Generated sheets can bleed a few pixels across cell boundaries. Keep the
    # main connected object and substantial interior details, not neighboring art.
    w, h = x1 - x0, y1 - y0
    mask = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            mask[y * w + x] = source.data[((y0 + y) * source.width + x0 + x) * 4 + 3] > 128
    components = []
    for initial in range(len(mask)):
        if not mask[initial]:
            continue
        stack, area = [initial], 0
        left, top, right, bottom = w, h, 0, 0
        mask[initial] = 0
        while stack:
            index = stack.pop()
            y, x = divmod(index, w)
            area += 1
            left, top, right, bottom = min(left, x), min(top, y), max(right, x), max(bottom, y)
            for yy in range(max(0, y - 1), min(h, y + 2)):
                for xx in range(max(0, x - 1), min(w, x + 2)):
                    neighbor = yy * w + xx
                    if mask[neighbor]:
                        mask[neighbor] = 0
                        stack.append(neighbor)
        components.append((area, left, top, right, bottom))
    if not components:
        raise ValueError('Empty sprite cell')
    main = max(components)
    selected = [main] + [part for part in components if part is not main and part[0] >= max(8, main[0] * .002) and part[1] > 0 and part[2] > 0 and part[3] < w - 1 and part[4] < h - 1]
    return x0 + min(p[1] for p in selected), y0 + min(p[2] for p in selected), x0 + max(p[3] for p in selected), y0 + max(p[4] for p in selected)


def cut_sprites(source):
    sprites, atlas, frames = {}, Image(*SPEC['atlasSize']), {}
    dx, dy, row_height = 2, 2, 0
    for index, name in enumerate(NAMES):
        x0, x1 = round(index % 4 * source.width / 4), round((index % 4 + 1) * source.width / 4)
        y0, y1 = round(index // 4 * source.height / 4), round((index // 4 + 1) * source.height / 4)
        left, top, right, bottom = sprite_bounds(source, x0, y0, x1, y1)
        sw, sh = right - left + 1, bottom - top + 1
        if name in SPEC['furniture']:
            definition = SPEC['furniture'][name]
            w, h = definition['frame']
            factor = min(definition['contentWidth'] / sw, (w - 4) / sw, (h - 4) / sh)
        else:
            w, h = SPEC['characterFrame']
            factor = min((w - 4) / sw, SPEC['characterContentHeight'] / sh)
        content = source.crop(left, top, sw, sh).resize(max(1, round(sw * factor)), max(1, round(sh * factor)))
        sprite = Image(w, h)
        sprite.paste(content, (w - content.width) // 2, h - content.height)
        sprite.save(OUT / 'sprites' / f'{name}.png')
        if dx + w + 2 > atlas.width:
            dx, dy, row_height = 2, dy + row_height + 4, 0
        if dy + h + 2 > atlas.height:
            raise ValueError('Atlas overflow')
        atlas.paste(sprite, dx, dy)
        sprites[name] = sprite
        frames[name] = {'frame': {'x': dx, 'y': dy, 'w': w, 'h': h}, 'rotated': False, 'trimmed': False, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h}, 'sourceSize': {'w': w, 'h': h}}
        dx, row_height = dx + w + 4, max(row_height, h)
    atlas.save(OUT / 'hotel-atlas.png')
    (OUT / 'hotel-atlas.json').write_text(json.dumps({'frames': frames, 'meta': {'app': 'Tokiwa Python pipeline', 'image': 'hotel-atlas.png', 'format': 'RGBA8888', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1'}}, indent=2) + '\n')
    return sprites


def material_tiles():
    materials = OUT / 'materials'
    tiles = []
    for variant in range(4):
        tile = Image(32, 32, '#aaa38e')
        rand = random.Random(512 + variant)
        for y in range(32):
            for x in range(32):
                noise = rand.randrange(-2, 3)
                tone = ((x + y + variant * 3) // 7) % 3
                tile.pixel(x, y, (169 + noise - tone, 164 + noise - tone, 144 + noise - tone))
        # Fine branching mineral veins, with a pale neighboring polished edge.
        points = [(0, 5 + variant * 3), (8, 9 + variant * 2), (16, 13 + variant), (23, 22 - variant), (31, 25 + variant)]
        for (x, y), (xx, yy) in zip(points, points[1:]):
            tile.line(x, y + 1, xx, yy + 1, '#e2dcc75c')
            tile.line(x, y, xx, yy, '#5e716156')
        tile.line(16, 13 + variant, 11, 26, '#6c7b6740')
        tile.line(11, 26, 6, 31, '#6c7b6740')
        tile.line(0, 0, 31, 0, '#d9cba975')
        tile.line(0, 0, 0, 31, '#d9cba958')
        tile.line(31, 0, 31, 31, '#4a55476b')
        tile.line(0, 31, 31, 31, '#4a55476b')
        tile.save(materials / f'marble-{variant}.png')
        tiles.append(tile)
    walnut, brass, velvet = Image(32, 32), Image(32, 32), Image(32, 32)
    bands = [(73, 47, 26), (116, 83, 38), (176, 137, 63), (222, 187, 102), (250, 226, 158), (190, 150, 74), (130, 93, 41), (89, 62, 30)]
    for y in range(32):
        for x in range(32):
            grain = round(math.sin(y * .44 + math.sin(x * .18) * 1.8) * 7)
            walnut.pixel(x, y, (64 + grain, 46 + grain, 33 + grain))
            brass.pixel(x, y, bands[min(7, x // 4)])
            pile = ((x // 2 + y // 3) % 3) * 3 + round(math.sin((x + y) * .17) * 3)
            velvet.pixel(x, y, (104 + pile, 40 + pile // 2, 48 + pile // 2))
    for y in (7, 21):
        walnut.line(0, y, 12, y + 2, '#a180514c')
        walnut.line(12, y + 2, 31, y - 1, '#221f1bc0')
    brass.line(17, 2, 17, 29, '#fff4c469')
    brass.line(3, 22, 8, 20, '#42341d72')
    velvet.line(0, 0, 31, 31, '#3a182b66')
    velvet.line(31, 0, 0, 31, '#3a182b66')
    velvet.ellipse(16, 16, 2, 2, '#3a172b')
    velvet.pixel(15, 15, '#bf7d7975')
    walnut.save(materials / 'walnut.png')
    brass.save(materials / 'brass.png')
    velvet.save(materials / 'velvet.png')
    sheet = Image(32 * 7, 32)
    for index, tile in enumerate(tiles + [brass, walnut, velvet]):
        sheet.paste(tile, index * 32, 0)
    sheet.save(OUT / 'material-tiles.png')
    return tiles


def background(sprites, lobby, night, tiles):
    c, rand = Image(lobby['width'], lobby['height'], '#232d2b'), random.Random(1928)
    # Japanese-Western lobby: sandstone plaster, chestnut columns and cornice.
    c.rect(16, 10, 448, 186, '#77715b' if not night else '#454f4b')
    for y in range(32, 178):
        for x in range(22, 459):
            if rand.random() < .04:
                c.pixel(x, y, '#e6c59113' if rand.random() > .5 else '#282b2520')
    for x in range(20, 470, 24):
        for y in range(42, 178, 22):
            c.polygon([(x, y - 3), (x + 3, y), (x, y + 3), (x - 3, y)], '#baa87a1b')
    for y, height, color in [(15, 6, '#251e1d'), (21, 3, '#b19a67'), (24, 4, '#49372a'), (28, 2, '#8e7047'), (181, 6, '#3f3027'), (187, 3, '#b19863'), (190, 9, '#302924'), (199, 3, '#ad9a72')]:
        c.rect(16, y, 448, height, color)
    # True 32×32 pavers, selected by the JSON tile layer, cached into the room.
    floor = Image(436, 477, '#9a927c')
    for row, cells in enumerate(lobby['floor']['tiles']):
        for col, tile in enumerate(cells):
            if tile >= 0:
                floor.paste(tiles[tile], col * lobby['tileSize'] - 22, row * lobby['tileSize'] - 202)
    c.paste(floor, 22, 202)
    for y, color in [(210, '#435a4c'), (214, '#c1ac7e'), (666, '#435a4c'), (671, '#c1ac7e')]:
        c.rect(24, y, 432, 2, color)
    # Indigo Japanese floral carpet, fine brass border and woven small motifs.
    for inset, color in [(0, '#263e39'), (3, '#ac8c52'), (6, '#3a4e4e'), (10, '#a28451'), (13, '#354d57')]:
        c.rect(52 + inset, 354 + inset, 239 - inset * 2, 170 - inset * 2, color)
    for x in range(68, 279, 9):
        for y in (370, 506):
            c.rect(x, y, 4, 3, '#b9985c')
        c.line(x, 351, x, 355, '#c2ad7b')
        c.line(x, 523, x, 527, '#c2ad7b')
    for y in range(376, 506, 9):
        for x in (67, 272):
            c.rect(x, y, 3, 4, '#b9985c')
    for y in range(384, 500, 19):
        for x in range(82, 270, 20):
            for dx, dy in [(-2, -2), (2, -2), (-2, 2), (2, 2)]:
                c.ellipse(x + dx, y + dy, 2, 2, '#bdaa7066')
            c.pixel(x, y, '#dbc28a88')
    c.polygon([(170, 396), (204, 437), (170, 480), (137, 437)], '#bda06b55')
    c.polygon([(170, 405), (196, 437), (170, 471), (145, 437)], '#263e4c')
    # Floor light projections point from the same upper-left source.
    for x in (81, 208):
        c.polygon([(x - 24, 202), (x + 24, 202), (x + 157, 430), (x + 42, 430)], '#76a6c512' if night else '#f7c27d26')
        for j in range(3):
            bx = x - 19 + j * 16
            c.polygon([(bx, 202), (bx + 2, 202), (bx + 109, 393), (bx + 104, 393)], '#1c35491c' if night else '#3943301d')
    # Side woodwork and a repeated fine grain. Walls remain outside walkable bounds.
    for x in (8, 459):
        c.rect(x, 17, 13, 657, '#352c25')
        c.rect(x + 1, 20, 2, 652, '#8e754e')
        c.rect(x + 4, 20, 1, 652, '#b7a16977')
        c.rect(x + 10, 20, 3, 652, '#211d1c')
    for x in (12, 136, 268, 353, 462):
        c.rect(x - 4, 30, 8, 155, '#49352a')
        c.rect(x - 5, 31, 10, 5, '#b59760')
        c.rect(x - 2, 38, 1, 141, '#b9995544')
        c.rect(x - 6, 179, 12, 6, '#89714d')
    for x in (16, 455):
        for y in (298, 512):
            for dx, dy, w, h, color in [(-4, -18, 8, 37, '#352b23'), (-5, -19, 10, 2, '#bd9b5c'), (-3, -15, 6, 23, '#a88a4c'), (-2, -13, 4, 18, '#f8da9b'), (-1, -11, 2, 14, '#fff0c2'), (-5, 9, 10, 2, '#bd9b5c')]:
                c.rect(x + dx, y + dy, w, h, color)
    # Imported sprites, not stand-ins, form the windows and elevator architecture.
    for obj in lobby['objects']:
        if not obj.get('static'):
            continue
        sprite = sprites[obj['sprite']]
        scale = obj.get('scale', 1)
        sprite = sprite.resize(round(sprite.width * scale), round(sprite.height * scale))
        c.paste(sprite, obj['x'] - sprite.width // 2, obj['y'] - sprite.height)
        if night and obj['sprite'] == 'window':
            x, y = obj['x'], obj['y']
            c.polygon([(x - 21, y - 97), (x + 19, y - 97), (x + 26, y - 12), (x - 26, y - 12)], '#163654c5')
            for i in range(12):
                c.pixel(x - 15 + rand.randrange(30), y - 85 + rand.randrange(62), '#e4dab28a')
    # Ceiling wire ends at the visible art, not at the padded frame boundary.
    for obj in lobby['objects']:
        if obj.get('ceiling'):
            sprite = sprites[obj['sprite']]
            top = next(y for y in range(sprite.height) if any(sprite.data[(y * sprite.width + x) * 4 + 3] > 128 for x in range(sprite.width)))
            c.line(obj['x'], 10, obj['x'], obj['y'] - sprite.height + top, '#b9955d')
    # Contact shadows and faint reflections are baked into two background textures.
    for obj in lobby['objects']:
        if obj.get('static') or obj.get('ceiling'):
            continue
        x, y = obj['x'], obj['y']
        foot, sprite = obj.get('collision'), sprites[obj['sprite']]
        reflection = sprite.resize(sprite.width, max(1, round(sprite.height * .3)))
        for yy in range(reflection.height):
            for xx in range(reflection.width):
                i = ((reflection.height - 1 - yy) * reflection.width + xx) * 4
                r, g, b, a = reflection.data[i:i + 4]
                c.pixel(x - reflection.width // 2 + xx, y + yy + 1, (r, g, b, round(a * .09 * (1 - yy / reflection.height))))
        if foot:
            c.ellipse(x + 5, y + 3, foot['w'] * .53, min(9, foot['h'] * .4), '#16292259')
            c.polygon([(x - sprite.width * .4, y - 5), (x + sprite.width * .4, y - 5), (x + sprite.width * .4 + 20, y + 11), (x - sprite.width * .3 + 16, y + 11)], '#162a241d')
    # Small entry inlay.
    for i in range(7):
        angle = math.pi + i / 6 * math.pi
        c.line(240, 678, 240 + math.cos(angle) * 62, 678 + math.sin(angle) * 28, '#c2a87366')
    # Clip architectural floor work to the same exact walkable shell.
    c.rect(0, 679, lobby['width'], lobby['height'] - 679, '#1f2e2c')
    c.rect(0, 0, 480, 10, '#202b29')
    if night:
        c.tint('#102739', .29)
    c.save(OUT / ('lobby-midnight.png' if night else 'lobby-evening.png'))
    return c


def make_glow():
    glow = Image(128, 128)
    for y in range(128):
        for x in range(128):
            distance = math.hypot(x - 63.5, y - 63.5) / 64
            alpha = round(max(0, 1 - distance) ** 2.4 * 155)
            i = (y * 128 + x) * 4
            glow.data[i:i + 4] = bytes((255, 188, 92, alpha))
    glow.save(OUT / 'glow.png')
    shadow = Image(32, 12)
    shadow.ellipse(16, 6, 12, 3, '#14251e80')
    shadow.save(OUT / 'player-shadow.png')


def preview(background_image, sprites, lobby, night):
    c = Image(lobby['width'], lobby['height'] + 80, '#111e20')
    c.paste(background_image, 0, 40)
    objects = sorted([o for o in lobby['objects'] if not o.get('static') and not o.get('ceiling')] + [{'sprite': 'guest', **lobby['spawn']}], key=lambda o: o['y'])
    for obj in objects:
        sprite = sprites[obj['sprite']]
        if night:
            sprite = sprite.crop(0, 0, sprite.width, sprite.height)
            # Match the Phaser setTint multiplicative night tint.
            for i in range(0, len(sprite.data), 4):
                for k, tint in enumerate((174, 187, 200)):
                    sprite.data[i + k] = round(sprite.data[i + k] * tint / 255)
        c.paste(sprite, obj['x'] - sprite.width // 2, obj['y'] - sprite.height + 40)
    # These previews verify asset composition; they do not simulate WebGL lighting.
    for obj in lobby['objects']:
        if obj.get('ceiling'):
            sprite = sprites[obj['sprite']]
            c.paste(sprite, obj['x'] - sprite.width // 2, obj['y'] - sprite.height + 40)
    c.save(ROOT / 'screenshots' / ('tokiwa-midnight-assets.png' if night else 'tokiwa-evening-assets.png'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--preview', action='store_true', help='also compose asset previews (not browser screenshots)')
    args = parser.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    lobby = json.loads((ROOT / 'maps/lobby.json').read_text())
    sprites = cut_sprites(Image.read(SOURCE))
    tiles = material_tiles()
    for night in (False, True):
        bg = background(sprites, lobby, night, tiles)
        if args.preview:
            preview(bg, sprites, lobby, night)
    make_glow()
    report = {'source': str(SOURCE.relative_to(ROOT)), 'sourceSha256': hashlib.sha256(SOURCE.read_bytes()).hexdigest(), 'sprites': len(sprites), 'atlas': SPEC['atlasSize'], 'tileSize': SPEC['tileSize'], 'characterFrame': SPEC['characterFrame'], 'furnitureFrames': {name: value['frame'] for name, value in SPEC['furniture'].items()}, 'resampling': 'nearest-neighbor', 'backgrounds': 2, 'pythonDependencies': []}
    (OUT / 'build-report.json').write_text(json.dumps(report, indent=2) + '\n')
    print('Built 16 sprites, Phaser atlas, 2 backgrounds, glow and shadow using Python stdlib.')


if __name__ == '__main__':
    main()
