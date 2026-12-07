"""Lower one courtyard bench, preserving the chime, gate and floor."""
from pathlib import Path
import numpy as np
from PIL import Image
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'courtyard.webp').convert('RGB'))
h,w=base.shape[:2]
out=np.zeros((h,w,4),dtype=np.uint8)
y=np.arange(h)
def smooth(x):
    t=np.clip(x,0,1)
    return t*t*(3-2*t)
for x in range(1070,1303):
    lip=291+np.clip((x-1084)*.207,0,45)
    k=lip+np.array([-61,-40,-24,-5,12,27,46,68])
    v=np.array([0,3,8,16,17,10,0,0])*smooth((x-1070)/11)*smooth((1303-x)/11)
    # Hanging blue slip ends above the bench: carry its pixels through unchanged.
    if x>=1250:v*=smooth((k-259)/27)
    src=np.interp(y,k+v,k)
    rows=np.where((y>=k[0])&(y<=k[-1]))[0]
    for c in range(3):
        out[rows,x,c]=np.round(np.interp(src[rows],y,base[:,x,c]))
    out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
Image.fromarray(out).save(art/'courtyard-scale-bench.webp',lossless=True,method=6)
