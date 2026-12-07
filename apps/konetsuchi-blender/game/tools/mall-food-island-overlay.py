"""Lower the front gift island, not the escalator, rear shelves or sample case."""
from pathlib import Path
import numpy as np
from PIL import Image
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'mall-food.webp').convert('RGB'))
h,w=base.shape[:2]
out=np.zeros((h,w,4),dtype=np.uint8)
y=np.arange(h)
k=np.array([382,391,400,412,422,435,456,479,484])
d=np.array([0,5,12,17,18,15,9,0,0])
rows=slice(k[0],k[-1]+1)
def ease(x):
 t=np.clip(x,0,1); return t*t*(3-2*t)
for x in range(689,873):
 a=ease((x-689)/13)*ease((873-x)/8)
 src=np.interp(y,k+d*a,k)
 for i in range(3):
  out[rows,x,i]=np.round(np.interp(src[rows],y,base[:,x,i]))
 out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
Image.fromarray(out).save(art/'mall-food-scale-island.webp',lossless=True,method=6)
