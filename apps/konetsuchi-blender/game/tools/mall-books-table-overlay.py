"""Lower the new-books table, leaving its floor contact and nearby shelves intact."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'mall-books.webp').convert('RGB'))
h,w=base.shape[:2]
out=np.zeros((h,w,4),dtype=np.uint8)
y=np.arange(h)
def ease(x):
 t=np.clip(x,0,1)
 return t*t*(3-2*t)
for x in range(304,557):
 lip=444-np.clip((x-340)*.157,0,35)
 k=lip+np.array([-73,-62,-42,-21,0,18,40,60,66])
 d=np.array([0,5,12,18,20,15,8,0,0])*ease((x-304)/15)*ease((557-x)/11)
 src=np.interp(y,k+d,k)
 rows=np.where((y>=k[0])&(y<=k[-1]))[0]
 for i in range(3):out[rows,x,i]=np.round(np.interp(src[rows],y,base[:,x,i]))
 out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
target=Image.new('L',(w,h))
ImageDraw.Draw(target).polygon([(311,435),(329,428),(339,406),(347,380),(373,381),(385,383),
                               (516,371),(524,389),(543,397),(552,404),(551,464),
                               (402,513),(318,511),(313,448)],fill=255)
a=np.asarray(target.filter(ImageFilter.GaussianBlur(2))).astype(float)/255
out[:,:,3]=np.round(out[:,:,3]*a).astype(np.uint8)
Image.fromarray(out).save(art/'mall-books-scale-table.webp',lossless=True,method=6)
