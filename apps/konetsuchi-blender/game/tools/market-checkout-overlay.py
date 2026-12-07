"""Lower the angled checkout counter and till, maintaining wall and floor contact."""
from pathlib import Path
import numpy as np
from PIL import Image
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'market.webp').convert('RGB'))
h,w=base.shape[:2]
out=np.zeros((h,w,4),dtype=np.uint8)
y=np.arange(h)
def ease(x):
 t=np.clip(x,0,1)
 return t*t*(3-2*t)
for x in range(1111,1376):
 lip=np.interp(x,[1118,1140,1200,1260,1292,1370],[392,399,440,467,482,479])
 k=lip+np.array([-151,-113,-88,-63,-42,-18,0,26,55,90,110,132])
 v=np.array([0,0,5,15,22,24,26,23,17,6,0,0])*ease((x-1111)/12)*ease((1376-x)/10)
 left=ease((1225-x)/35)
 left_lip=max(398,lip)
 left_k=np.array([313,332,355,371,388,left_lip+14,left_lip+41,left_lip+63,left_lip+81])
 left_v=np.array([0,0,2,7,24,24,16,6,0])*ease((x-1111)/12)
 if x>=1320:v*=ease((k-347)/31)
 dst=np.interp(y,k,k+v,left=0,right=0) # replace by identity below, then blend
 in_right=(y>=k[0])&(y<=k[-1])
 delta_right=np.where(in_right,dst-y,0)
 delta_left=np.interp(y,left_k,left_v,left=0,right=0)
 dest=y+delta_left*left+delta_right*(1-left)
 src=np.interp(y,dest,y)
 rows=np.where(np.abs(src-y)>.01)[0]

 for i in range(3):
  out[rows,x,i]=np.round(np.interp(src[rows],y,base[:,x,i]))
 out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
Image.fromarray(out).save(art/'market-scale-checkout.webp',lossless=True,method=6)
