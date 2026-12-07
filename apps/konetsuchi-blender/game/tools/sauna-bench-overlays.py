"""Create two localized, lossless overlays from the original clay artwork."""
from pathlib import Path
import numpy as np
from PIL import Image
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'sauna.webp').convert('RGB'))
h,w=base.shape[:2]
y=np.arange(h)
def ease(v):
    v=np.clip(v,0,1)
    return v*v*(3-2*v)
def overlay(name,x0,x1,geometry):
    out=np.zeros((h,w,4),dtype=np.uint8)
    for x in range(x0,x1):
        knots,shift=geometry(x)
        src=np.interp(y,knots+shift,knots,left=knots[0],right=knots[-1])
        src[(y<knots[0])|(y>knots[-1])]=y[(y<knots[0])|(y>knots[-1])]
        yr=np.where(abs(src-y)>1e-6)[0]
        for i in range(3):
            out[yr,x,i]=np.round(np.interp(src[yr],y,base[:,x,i]))
        out[yr,x,3]=np.uint8(np.round(255*np.clip(abs(src[yr]-y[yr])*2,0,1)))
    Image.fromarray(out).save(art/('sauna-scale-'+name+'.webp'),lossless=True,method=6)
def rear(x):
    k=np.array([206,238,277,303,333,355,386,405,439,449])
    v=np.array([0,16,22,22,19,21,20,10,0,0],float)
    v*=ease((x-295)/13)*ease((1118-x)/10)
    v[5:]*=ease((x-318)/69)  # Do not move the foreground stove or the guard.
    v[-3:]*=ease((1060-x)/15) if x>1045 else 1
    return k,v
def side(x):
    # The rail slopes toward the viewer. Move each vertical slice relative to the
    # original tread, keeping the floor/feet anchored and clearing the wall lamp.
    center=np.interp(x,[1048,1061,1080,1100,1125,1152,1275,1337],[429,431,454,480,523,553,553,493])
    k=center+np.array([-138,-96,-76,-55,-28,0,21,44,72,90])
    v=np.array([0,3,5,10,17,21,16,7,0,0],float)
    v*=ease((x-1032)/27)*ease((1349-x)/16)
    v*=ease((k-408)/20) if x<1118 else 1
    return k,v
overlay('rear',295,1118,rear)
overlay('side',1032,1349,side)
