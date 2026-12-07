"""Lower the radio cabinet while preserving its finish and floor contact."""
from pathlib import Path
import numpy as np
from PIL import Image
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'reuse.webp').convert('RGB'))
h,w=base.shape[:2]
out=np.zeros((h,w,4),dtype=np.uint8)
y=np.arange(h)
k=np.array([232,267,279,307,349,378,401,438,474,484])
v=np.array([0,3,10,22,28,31,27,12,0,0])
rows=slice(k[0],k[-1]+1)
def ease(x):
 t=np.clip(x,0,1)
 return t*t*(3-2*t)
for x in range(346,694):
 weight=ease((x-346)/18)*ease((694-x)/9)
 local=v*weight
 src=np.interp(y,k+local,k)
 for i in range(3):
  out[rows,x,i]=np.round(np.interp(src[rows],y,base[:,x,i]))
 out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
# Recover the part of the straight wood sill above the low tabletop, in the
# gaps between the radio, vase and book stack.
for yy in range(313,372):
 for x in range(348,694):
  keep=max(ease((x-367)/11)*ease((425-x)/10),ease((x-440)/8)*ease((609-x)/9))
  mask=(1-keep)*ease((yy-313)/7)*ease((372-yy)/10)*ease((x-348)/12)*ease((694-x)/10)
  if mask<.015:continue
  sx=1000+min((x-348)%98,97-((x-348)%98))
  a=out[yy,x,3]/255
  rgb=out[yy,x,:3]*a+base[yy,x]*(1-a)
  out[yy,x,:3]=np.round(rgb*(1-mask)+base[yy,sx]*mask)
  out[yy,x,3]=255
Image.fromarray(out).save(art/'reuse-scale-radio.webp',lossless=True,method=6)
