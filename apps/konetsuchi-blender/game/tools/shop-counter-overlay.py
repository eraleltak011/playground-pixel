"""Calibrate counter height without editing the cooler or the floor grid."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
art=Path(__file__).resolve().parents[1]/'public/art'
base=np.asarray(Image.open(art/'shop.webp').convert('RGB'))
h,w=base.shape[:2]
knots=np.array([211,232,245,268,305,326,345,374,405,428])
shift=np.array([0,4,13,20,24,25,23,16,5,0])
out=np.zeros((h,w,4),dtype=np.uint8)
y=np.arange(h)
def smooth(x):
    t=np.clip(x,0,1)
    return t*t*(3-2*t)
for x in range(700,1102):
    weight=smooth((x-700)/35)*smooth((1102-x)/20)
    src=np.interp(y,knots+shift*weight,knots)
    rows=slice(knots[0],knots[-1]+1)
    for c in range(3):
        out[rows,x,c]=np.round(np.interp(src[rows],y,base[:,x,c]))
    out[rows,x,3]=np.round(255*np.clip(abs(src[rows]-y[rows])*2,0,1)).astype(np.uint8)
# Rebuild the narrow visible strip behind the lowered objects from the
# original horizontal sill. Keep the warped cutouts for vase, jars and till.
fg=Image.new('L',(w,h),0)
draw=ImageDraw.Draw(fg)
for points in [
    [(756,300),(777,300),(778,322),(787,337),(788,355),(742,357),(745,329)],
    [(815,275),(834,275),(843,299),(847,355),(801,356),(803,304)],
    [(865,275),(881,275),(890,303),(894,356),(848,356),(850,305)],
    [(908,275),(923,275),(937,307),(940,354),(896,355),(896,303)],
    [(961,249),(1050,249),(1050,292),(1066,301),(1069,320),(1054,323),
     (1050,356),(950,357),(950,318),(944,313),(945,301),(954,296)]
]:
    draw.polygon(points,fill=255)
fg=np.asarray(fg.filter(ImageFilter.GaussianBlur(1.6)))
for yy in range(309,346):
    for x in range(695,1101):
        bound=smooth((x-695)/15)*smooth((1101-x)/7)
        mask=bound*smooth((yy-309)/6)*smooth((346-yy)/7)*(1-fg[yy,x]/255)
        if mask<.01:continue
        sx=648+min((x-695)%140,139-((x-695)%140))
        orig_alpha=out[yy,x,3]/255
        existing=out[yy,x,:3]*orig_alpha+base[yy,x]*(1-orig_alpha)
        out[yy,x,:3]=np.round(existing*(1-mask)+base[yy,sx]*mask)
        out[yy,x,3]=255
Image.fromarray(out).save(art/'shop-scale-counter.webp',lossless=True,method=6)
