"""Make two independent, floor-anchored furniture overlays for the 2F scene."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from random import Random
import math

root=Path(__file__).resolve().parents[1]/"public/art"
original=Image.open(root/"mall-style.webp").convert("RGBA")
W,H=original.size
rng=Random(518)
blank=lambda:Image.new("RGBA",(W,H))
def mix(a,b,t):return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def poly(target,points,color):
    ImageDraw.Draw(target).polygon(points,fill=color)
def stroke(target,points,color,width=1):
    ImageDraw.Draw(target).line(points,fill=color,width=width,joint="curve")
def put_quad(dst,src,quad):
    # inverse projective paste (dst pixels -> unwarped patch coordinates)
    import numpy as np
    patch_w,patch_h=src.size
    box=(int(min(x for x,y in quad)),int(min(y for x,y in quad)),
         int(max(x for x,y in quad))+1,int(max(y for x,y in quad))+1)
    left,top,right,bottom=box
    a,b=[],[]
    for (X,Y),(u,v) in zip(quad,[(0,0),(patch_w-1,0),(patch_w-1,patch_h-1),(0,patch_h-1)]):
        x,y=X-left,Y-top
        a.extend(([x,y,1,0,0,0,-x*u,-y*u],[0,0,0,x,y,1,-x*v,-y*v])); b.extend((u,v))
    pix=src.transform((right-left,bottom-top),Image.Transform.PERSPECTIVE,np.linalg.solve(a,b),Image.Resampling.BICUBIC)
    trim=Image.new("L",pix.size); ImageDraw.Draw(trim).polygon([(x-left,y-top) for x,y in quad],fill=255)
    pix.putalpha(trim); dst.alpha_composite(pix,(left,top))
def boards(size,base=(169,137,109)):
    w,h=size; image=Image.new("RGB",size); pix=image.load()
    for y in range(h):
        for x in range(w):
            plank=x//16
            groove= (3 if x%16==0 else -3 if x%16==15 else 0)
            grain=2.2*math.sin(.9*x+.08*math.sin(y*.11))+1.7*math.sin(.71*x+y*.027)
            delta=round((17*math.cos(plank*.92)-.073*y+groove+grain)*.65+rng.uniform(-1.25,1.25))
            pix[x,y]=tuple(max(0,min(255,n+delta)) for n in base)
    return image
shelf=blank()
# Replace the ceiling-high right-hand display without rewriting the floor,
# mirror, potted plant, front posts, or any walking coordinates.
put_quad(shelf,boards((156,430),(172,138,106)),[(1222,239),(1378,183),(1378,638),(1222,555)])
stroke(shelf,[(1222,239),(1222,552)],(128,91,61,255),4)
stroke(shelf,[(1223,239),(1377,184)],(215,171,121,255),5)
# Low tinted rails and a real shadow ground the wall surround into the existing alcove.
polish=blank()
poly(polish,[(1225,242),(1376,186),(1376,201),(1225,255)],(83,48,25,112))
poly(polish,[(1225,239),(1235,235),(1235,422),(1225,419)],(84,43,21,92))
poly(polish,[(1364,190),(1376,186),(1376,475),(1364,471)],(79,44,29,88))
shelf.alpha_composite(polish.filter(ImageFilter.GaussianBlur(4.5)))
stroke(shelf,[(1225,261),(1376,207)],(228,193,142,255),2)
stroke(shelf,[(1224,383),(1377,409)],(157,117,83,255),3)
# A single textile display set in the panel balances the low cabinet.
poly(shelf,[(1273,283),(1335,275),(1335,350),(1273,350)],(104,70,47,255))
poly(shelf,[(1278,287),(1329,280),(1329,345),(1278,345)],(227,199,158,255))
for i,c in enumerate(((144,155,130,255),(166,108,90,255),(190,153,103,255))):
    y=297+i*12; poly(shelf,[(1287,y),(1319,y-3),(1319,y+4),(1287,y+7)],c)
stroke(shelf,[(1273,350),(1336,350)],(137,91,56,255),3)
# Reuse the physical shelves, baskets and folded towels from the old plate.
stock=original.transform((154,220),Image.Transform.QUAD,(1227,379,1227,552,1377,632,1377,411),Image.Resampling.BICUBIC)
# A side-on alcove has its own perspective; head and toe checks use the
# near and far uprights, rather than the image rectangle's diagonal.
put_quad(shelf,stock,[(1226,421),(1377,484),(1377,635),(1226,553)])
poly(shelf,[(1221,415),(1377,477),(1378,485),(1227,427),(1221,425)],(183,130,86,255))
stroke(shelf,[(1223,417),(1376,479)],(235,190,136,255),2)
stroke(shelf,[(1225,426),(1225,553)],(125,87,58,255),3)
stroke(shelf,[(1377,485),(1377,635)],(138,96,61,255),2)
shelf.save(root/"mall-scale-shelf.webp","WEBP",quality=95,method=6)

door=blank()
# A small service/fitting door fits on the recessed panel at the foot of the
# escalator. It replaces that panel's high decorative lattice, not the stairs.
def patch(xy,box,shade=0):
    tile=original.crop(box).resize((xy[2]-xy[0],xy[3]-xy[1]),Image.Resampling.BICUBIC)
    if shade:
        tile=Image.blend(tile,Image.new("RGBA",tile.size,(125,91,71,255)),shade)
    door.alpha_composite(tile,xy[:2])
# Cover the small lattice, keeping the warm original plaster texture.
patch((887,282,953,376),(890,354,902,379))
# Add a floor shadow that keeps the new outline grounded.
shadow=blank(); ImageDraw.Draw(shadow).polygon([(883,447),(941,446),(952,455),(888,459)],fill=(72,42,26,120))
door.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(3.2)))
frame=[(886,295),(945,291),(945,450),(886,451)]
poly(door,frame,(112,78,54,255))
put_quad(door,boards((58,155),(199,158,114)),[(890,299),(941,295),(941,447),(890,448)])
stroke(door,[(888,450),(888,297),(945,293)],(222,177,128,255),3)
stroke(door,[(943,297),(943,448),(889,450)],(101,70,50,255),2)
# Hardwood trim and inset glass. Tiny plaque intentionally has no fake text.
for y in (309,432):
    stroke(door,[(892,y),(938,y-2)],(231,187,139,255),2)
poly(door,[(899,315),(932,313),(932,360),(899,361)],(122,90,72,255))
poly(door,[(902,318),(929,316),(929,357),(902,358)],(155,133,109,255))
stroke(door,[(914,318),(914,356)],(213,175,130,255),2)
stroke(door,[(903,334),(928,333)],(213,175,130,255),2)
d=ImageDraw.Draw(door)
d.rounded_rectangle((927,381,935,388),radius=3,fill=(117,76,52,255))
d.rounded_rectangle((922,380,934,383),radius=2,fill=(229,179,104,255))
stroke(door,[(890,451),(944,450)],(93,69,50,255),2)
# Restore the actual near escalator silhouette, which passes in front of the door.
stair_mask=Image.new("L",(W,H))
poly(stair_mask,[(907,471),(907,418),(912,403),(926,391),(937,382),(953,350),(989,267),(1022,205),(1093,204),(1120,500),(925,500)],255)
# Cut the overlay, rather than copying a second image over it.
from PIL import ImageChops
door.putalpha(ImageChops.multiply(door.getchannel("A"),ImageChops.invert(stair_mask.filter(ImageFilter.GaussianBlur(.75)))))
door.save(root/"mall-scale-door.webp","WEBP",quality=95,method=6)
review=original.copy();review.alpha_composite(shelf);review.alpha_composite(door);review.convert("RGB").save("/tmp/mall-scale-review.jpg",quality=92)
