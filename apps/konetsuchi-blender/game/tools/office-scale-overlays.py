"""Lower the office desk and resize the unused frosted door, separately."""
from pathlib import Path
import numpy as np
from PIL import Image
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'office.webp').convert('RGB'))
h,w=base.shape[:2]
y=np.arange(h)
def ease(x):
 t=np.clip(x,0,1)
 return t*t*(3-2*t)
def make(name,x0,x1,blend,knots,drop):
 out=np.zeros((h,w,4),dtype=np.uint8)
 k=np.array(knots);d=np.array(drop)
 rows=slice(k[0],k[-1]+1)
 for x in range(x0,x1):
   src=np.interp(y,k+d*ease((x-x0)/blend)*ease((x1-x)/blend),k)
   for i in range(3):
     out[rows,x,i]=np.round(np.interp(src[rows],y,base[:,x,i]))
   out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
 Image.fromarray(out).save(art/('office-scale-'+name+'.webp'),lossless=True,method=6)
make('desk',833,1110,13,[263,286,310,325,348,370,404,441,465],[0,24,24,25,29,27,20,7,0])
make('door',628,838,11,[123,162,205,250,289,313,365,412,438],[0,37,35,30,32,34,21,5,0])
