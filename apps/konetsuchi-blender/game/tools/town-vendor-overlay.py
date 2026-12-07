"""Compress the vending cabinet vertically, keeping its feet and flowerpots fixed."""
from pathlib import Path
import numpy as np
from PIL import Image
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'town.webp').convert('RGB'))
h,w=base.shape[:2]
out=np.zeros((h,w,4),dtype=np.uint8)
y=np.arange(h)
k=np.array([218,250,270,305,346,365,401,425,445])
v=np.array([0,27,24,21,17,14,7,3,0])
def ease(x):
 t=np.clip(x,0,1)
 return t*t*(3-2*t)
rows=slice(k[0],k[-1]+1)
for x in range(78,235):
 weight=ease((x-78)/13)*ease((235-x)/9)
 local=v*weight*np.where(k<402,1,ease((x-90)/50))
 src=np.interp(y,k+local,k)
 for i in range(3):
  out[rows,x,i]=np.round(np.interp(src[rows],y,base[:,x,i]))
 out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
Image.fromarray(out).save(art/'town-scale-vendor.webp',lossless=True,method=6)
