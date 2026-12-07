"""Prepare named, independently switchable overlays from the clay art master."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter

root=Path(__file__).resolve().parents[1]/"public/art"
base=Image.open(root/"mall-style.webp").convert("RGB")
master=Image.open(sys.argv[1]).convert("RGB").resize(base.size,Image.Resampling.LANCZOS)

def plate(pic,corners,name):
    mask=Image.new("L",base.size)
    ImageDraw.Draw(mask).polygon(corners,fill=255)
    asset=pic.convert("RGBA");asset.putalpha(mask.filter(ImageFilter.GaussianBlur(2.1)))
    asset.save(root/f"mall-scale-{name}.webp",quality=95,method=6)

w,h=base.size
source=np.array(master);result=source.copy()
# Art-directed finish: reproject the cabinet's pelmet over the alcove.
# Keep the rear and near toes in the original places and use the same depth-
# adjusted vertical proportion on both uprights instead of a giant near shelf.
for x in range(1218,1383):
    q=min(1,max(0,(x-1221)/(1379-1221)))
    lintel=239-57*q
    donor=392+15*q
    new=419+66*q
    floor=552+84*q
    # Keep the framed swatch above the cabinet, with no moving horizontal seam.
    yi=np.arange(h)
    ys=np.interp(yi,[0,lintel,new,floor,h-1],[0,lintel,donor,floor,h-1])
    a=np.floor(ys).astype(int);b=np.minimum(h-1,a+1)
    f=(ys-a)[:,None]
    result[:,x]=(source[a,x]*(1-f)+source[b,x]*f).round().astype(np.uint8)
plate(Image.fromarray(result),[(1219,239),(1381,180),(1381,639),(1217,556)],"shelf")
# The generated plate already contains the original foreground escalator
# silhouette, now correctly in front of the new door.
plate(master,[(880,280),(960,282),(957,414),(926,449),(887,454),(880,442)],"door")
review=base.convert("RGBA")
for n in ('shelf','door'): review.alpha_composite(Image.open(root/f"mall-scale-{n}.webp").convert("RGBA"))
review.convert("RGB").save('/tmp/mall-scale-final.jpg',quality=92)
