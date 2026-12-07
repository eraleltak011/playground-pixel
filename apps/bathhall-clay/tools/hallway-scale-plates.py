"""Reproject existing clay props without moving doorways or the hall floor."""
from pathlib import Path
from PIL import Image, ImageFilter, ImageDraw, ImageEnhance
import numpy as np

art=Path(__file__).resolve().parents[1]/"public/art"
base=Image.open(art/"hallway.webp").convert("RGBA")
W,H=base.size
src=np.asarray(base)
def mask_and_save(layer,mask,name):
    layer.putalpha(mask.filter(ImageFilter.GaussianBlur(1.6)))
    out=art/("hall-scale-"+name+".webp")
    layer.save(out,"WEBP",quality=95,method=6)
    return Image.open(out).convert("RGBA")
def warp_region(dst,x1,x2,lo,hi,take):
    y=np.arange(lo,hi)
    yy=take(y)
    a=np.floor(yy).astype(int); b=np.minimum(H-1,a+1)
    w=(yy-a)[:,None,None]
    dst[lo:hi,x1:x2]=(src[a,x1:x2]*(1-w)+src[b,x1:x2]*w).round().astype(np.uint8)
door=src.copy(); dm=Image.new("L",base.size)
# Door lintels were ~265 px above floor. 183 px now, and 123 px beneath noren;
# this leaves ~16 px of headroom for the approved center-follow character.
for left,right in [(168,393),(459,669),(756,978),(1038,1269)]:
    warp_region(door,left,right,149,450,
     lambda y:np.interp(y,[149,265,325,449],[149,181,297,449]))
    ImageDraw.Draw(dm).rectangle((left,150,right-1,448),fill=255)
door_plate=mask_and_save(Image.fromarray(door),dm,"thresholds")
# The rack retains its three tiers and the same strip of plaster to either side.
# Establish the top near y309; leave the bottom and floorboard at the old height.
shelf=src.copy()
warp_region(shelf,673,753,230,410,
 lambda y:np.interp(y,[230,311,409],[230,262,409]))
sm=Image.new("L",base.size);ImageDraw.Draw(sm).rectangle((675,232,751,408),fill=255)
shelf_plate=mask_and_save(Image.fromarray(shelf),sm,"postcards")
review=base.copy()
review.alpha_composite(door_plate);review.alpha_composite(shelf_plate)
review.convert("RGB").save("/tmp/hallway-scale-review.jpg",quality=93)
