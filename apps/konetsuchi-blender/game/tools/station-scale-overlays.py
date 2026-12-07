"""Lower the station bench and readers without moving the floor markings."""
from pathlib import Path
import numpy as np
from PIL import Image
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'station.webp').convert('RGB'))
h,w=base.shape[:2]
y=np.arange(h)
def ease(x):
 t=np.clip(x,0,1); return t*t*(3-2*t)
def make(name,x0,x1,edge,profile):
 out=np.zeros((h,w,4),dtype=np.uint8)
 for x in range(x0,x1):
  k,d=profile(x)
  src=np.interp(y,k+d*ease((x-x0)/edge)*ease((x1-x)/edge),k)
  rows=np.where((y>=k[0])&(y<=k[-1]))[0]
  for i in range(3):out[rows,x,i]=np.round(np.interp(src[rows],y,base[:,x,i]))
  out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
 Image.fromarray(out).save(art/('station-scale-'+name+'.webp'),lossless=True,method=6)
def bench(x):
 lip=np.interp(x,[1101,1145,1245,1317],[473,484,526,535])
 k=lip+np.array([-72,-49,-25,-4,13,33,53])
 return k,np.array([0,9,16,20,15,5,0])
def gates(x):
 return np.array([372,379,398,423,446,467]),np.array([0,16,17,12,5,0])
make('bench',1090,1327,13,bench)
make('gates',536,781,10,gates)
