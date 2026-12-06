"""Checks the offline pipeline without requiring Pillow or a GPU."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from pixels import Image
from build_assets import sprite_bounds

ROOT = Path(__file__).resolve().parents[1]


class AssetsTest(unittest.TestCase):
    def test_png_roundtrip_keeps_rgba(self):
        image = Image(3, 2)
        image.pixel(0, 0, '#c0a070')
        image.pixel(1, 0, '#10203080')
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'roundtrip.png'
            image.save(path)
            result = Image.read(path)
        self.assertEqual((result.width, result.height), (3, 2))
        self.assertEqual(result.data, image.data)

    def test_nearest_resize_introduces_no_colors(self):
        source = Image(2, 1)
        source.pixel(0, 0, '#ff0000')
        source.pixel(1, 0, '#0000ff')
        scaled = source.resize(8, 4)
        colors = {bytes(scaled.data[i:i + 4]) for i in range(0, len(scaled.data), 4)}
        self.assertEqual(colors, {bytes.fromhex('ff0000ff'), bytes.fromhex('0000ffff')})

    def test_neighboring_sprite_bleed_does_not_shift_foot_anchor(self):
        source = Image(20, 20)
        source.rect(3, 4, 12, 10, "#ffffffff")
        source.rect(1, 19, 3, 1, "#ffffffff")
        self.assertEqual(sprite_bounds(source, 0, 0, 20, 20), (3, 4, 14, 13))

    def test_atlas_frames_do_not_overlap(self):
        atlas = json.loads((ROOT / 'public/assets/hotel-atlas.json').read_text())
        boxes = [value['frame'] for value in atlas['frames'].values()]
        self.assertEqual(len(boxes), 16)
        for index, a in enumerate(boxes):
            for b in boxes[index + 1:]:
                self.assertFalse(a['x'] < b['x'] + b['w'] and b['x'] < a['x'] + a['w'] and a['y'] < b['y'] + b['h'] and b['y'] < a['y'] + a['h'])

    def test_public_textures_have_expected_sizes(self):
        for name, size in [('hotel-atlas.png', (1024, 512)), ('lobby-evening.png', (480, 704)), ('lobby-midnight.png', (480, 704)), ('glow.png', (128, 128))]:
            image = Image.read(ROOT / 'public/assets' / name)
            self.assertEqual((image.width, image.height), size, name)

    def test_fixed_character_and_furniture_dimensions(self):
        spec = json.loads((ROOT / 'assets/spec.json').read_text())
        frames = json.loads((ROOT / 'public/assets/hotel-atlas.json').read_text())['frames']
        for name in ('guest', 'guestWalk', 'bellhop', 'bellhopWalk'):
            frame = frames[name]['frame']
            self.assertEqual((frame['w'], frame['h']), (48, 64), name)
            sprite = Image.read(ROOT / 'public/assets/sprites' / f'{name}.png')
            self.assertEqual((sprite.width, sprite.height), (48, 64))
            # Every pose's opaque foot lands on the same final frame row.
            self.assertTrue(any(sprite.data[((63 * 48 + x) * 4) + 3] > 128 for x in range(48)), name)
        for name in spec['furniture']:
            frame = frames[name]['frame']
            self.assertTrue(64 <= frame['w'] <= 256 and 64 <= frame['h'] <= 256, name)
            sprite = Image.read(ROOT / 'public/assets/sprites' / f'{name}.png')
            self.assertEqual((sprite.width, sprite.height), tuple(spec['furniture'][name]['frame']))

    def test_material_tiles_and_map_share_a_32_pixel_grid(self):
        for name in ['marble-0', 'marble-1', 'marble-2', 'marble-3', 'brass', 'walnut', 'velvet']:
            tile = Image.read(ROOT / 'public/assets/materials' / f'{name}.png')
            self.assertEqual((tile.width, tile.height), (32, 32), name)
        lobby = json.loads((ROOT / 'maps/lobby.json').read_text())
        floor = lobby['floor']
        self.assertEqual(lobby['tileSize'], 32)
        self.assertEqual(lobby['width'], floor['width'] * 32)
        self.assertEqual(lobby['height'], floor['height'] * 32)
        self.assertEqual(len(floor['tiles']), floor['height'])
        self.assertEqual(32 % lobby['gridSize'], 0)
        for row in floor['tiles']:
            self.assertEqual(len(row), floor['width'])
            self.assertTrue(all(tile in (-1, 0, 1, 2, 3) for tile in row))

    def test_environment_textures_differ(self):
        self.assertNotEqual((ROOT / 'public/assets/lobby-evening.png').read_bytes(), (ROOT / 'public/assets/lobby-midnight.png').read_bytes())


if __name__ == '__main__':
    unittest.main()
