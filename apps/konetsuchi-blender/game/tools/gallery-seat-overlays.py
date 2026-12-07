"""Shorten the four rear clay stools below the unmodified display plinth."""
from pathlib import Path
import numpy as np
from PIL import Image
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'pachinko.webp').convert('RGB'))
h,w=base.shape[:2]
out=np.zeros((h,w,4),dtype=np.uint8)
y=np.arange(h)
k=np.array([394,402,432,454,461,479])
d=np.array([0,15,15,3,0,0])
rows=slice(k[0],k[-1]+1)
def ease(x):
 t=np.clip(x,0,1)
 return t*t*(3-2*t)
for x in range(484,981):
 amount=ease((x-484)/16)*ease((981-x)/24)
 src=np.interp(y,k+d*amount,k)
 for i in range(3):
  out[rows,x,i]=np.round(np.interp(src[rows],y,base[:,x,i]))
 out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
Image.fromarray(out).save(art/'gallery-scale-rear.webp',lossless=True,method=6)
