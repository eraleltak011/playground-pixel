"""Lower the bench and the nearby bucket using the original clay texture."""
from pathlib import Path

from PIL import Image
import numpy as np

ART = Path(__file__).resolve().parents[1] / "public/art"
base = Image.open(ART / "outdoor.webp").convert("RGB")
w, h = base.size
pixels = np.array(base)
overlay = np.zeros((h,w,4), dtype=np.uint8)
y = np.arange(h)
knots = np.array([309, 347, 364, 400, 431, 452, 474, 501, 530, 550])
push = np.array([0, 8, 15, 22, 24, 25, 16, 7, 0, 0])
# Feet remain planted. Blend sideways into the paving and wall, clear of the gate,
# pool, trees and lamps. The monotonic vertical warp never folds over itself.
def smoothstep(x):
    x = np.clip(x,0,1)
    return x*x*(3-2*x)

for x in range(1185,1392):
    weight = smoothstep((x-1185)/32) * smoothstep((1392-x)/12)
    sample = np.interp(y,knots + weight*push,knots,left=309,right=550)
    for c in range(3):
        overlay[309:551,x,c] = np.round(np.interp(sample[309:551],y,pixels[:,x,c]))
    overlay[309:551,x,3] = np.uint8(np.round(255*np.clip(np.abs(sample[309:551]-y[309:551])*2,0,1)))
Image.fromarray(overlay).save(ART / "outdoor-scale-bench.webp",lossless=True,method=6)
