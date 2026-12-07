"""Render every prop: a contact sheet (out/props-sheet.png) and one cropped transparent
webp per prop (game/public/art/props/<name>.webp), lit and angled like the rooms.

  blender --background --python blender/props_sheet.py
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import clay  # noqa: E402
import props  # noqa: E402
import numpy as np  # noqa: E402

bpy = clay.bpy
PROPS = [  # name, builder, kwargs, camera distance
    ('bench', props.bench, {}, 4.2),
    ('basket', props.basket, {}, 3.0),
    ('plant', props.plant, {}, 3.4),
    ('vending', props.vending, {}, 5.5),
    ('wash-station', props.wash_station, {}, 6.5),
    ('stool', props.stool, {}, 2.4),
    ('mat', props.mat, {'w': 1.6, 'd': 0.7}, 4.0),
]
ELEV = math.radians(22)   # similar to the room cameras
out_dir = os.path.join(clay.DEMO, 'game', 'public', 'art', 'props')
os.makedirs(out_dir, exist_ok=True)

for name, build, kw, dist in PROPS:
    scene = clay.reset_scene()
    props._M.clear()
    clay.setup_render(scene, width=640, height=640, samples=64)
    build(name, 0, 0, **kw)
    clay.sun('key', (math.radians(50), math.radians(-18), math.radians(-38)), 4.0, angle=8)
    clay.area_light('fill', (0, -4, 4), (math.radians(45), 0, 0), 6, 220, color=(1, 0.86, 0.72))
    clay.area_light('rim', (1.5, 3, 3), (math.radians(-50), math.radians(20), 0), 3, 120, color=(1, 0.8, 0.6))
    target = (0, 0, {'mat': 0.05, 'wash-station': 1.2, 'stool': 0.22}.get(name, 0.55))
    clay.camera_look(scene, (0, -dist * math.cos(ELEV), target[2] + dist * math.sin(ELEV)), target, lens=50)
    raw = os.path.join(clay.DEMO, 'out', f'prop-{name}.png')
    scene.render.filepath = raw
    bpy.ops.render.render(write_still=True)

    # crop to the alpha bounds (+ small margin) and save a transparent webp
    img = bpy.data.images.load(raw)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    ys, xs = np.nonzero(px[..., 3] > 0.02)
    m = 6
    y0, y1 = max(ys.min() - m, 0), min(ys.max() + m + 1, h)
    x0, x1 = max(xs.min() - m, 0), min(xs.max() + m + 1, w)
    crop = np.ascontiguousarray(px[y0:y1, x0:x1])
    out = bpy.data.images.new(f'{name}_crop', x1 - x0, y1 - y0, alpha=True)
    out.pixels.foreach_set(crop.ravel())
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.image_settings.quality = 92
    out.save_render(os.path.join(out_dir, f'{name}.webp'), scene=scene)
    print('PROP', name, x1 - x0, y1 - y0)
print('DONE')
