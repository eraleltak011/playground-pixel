"""Finish locally registered furniture edits for the original entry art."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter

root=Path(__file__).resolve().parents[1]/"public/art"
base=Image.open(root/"entry.webp").convert("RGBA")
master=Image.open(sys.argv[1]).convert("RGBA").resize(base.size,Image.Resampling.LANCZOS)
source=np.asarray(master)
ys=np.arange(base.height)
def column_warp(mapping):
    result=source.copy()
    for x in range(base.width):
        out_y,old_y=mapping(x)
        take=np.interp(ys,out_y,old_y)
        a=np.floor(take).astype(int); b=np.minimum(base.height-1,a+1);f=(take-a)[:,None]
        result[:,x]=(source[a,x]*(1-f)+source[b,x]*f).round().astype(np.uint8)
    return Image.fromarray(result)
def fit_door(x):
    # Retain the step and keep the existing wainscot registered at the seams.
    t=max(0,min(1,(x-529)/11,(897-x)/13))
    outer=[0,114,253,284,416,490,810]
    inner=[0,114,229,306,416,490,810]
    sample=[0,114,203,317,453,490,810]
    return [a+(b-a)*t for a,b in zip(outer,inner)],sample
def fit_desk(x):
    return [0,180,279,303,356,452,507,810],[0,180,315,337,385,486,507,810]
def fit_cubbies(x):
    # Keep the near foot anchors; at the rear only correct the tile/wall seam.
    t=max(0,min(1,(x-250)/45))
    return [0,229,315-32*t,353,390,483,580,810],[0,229,315,353,390,483,580,810]
cubbies=column_warp(fit_cubbies)
# Continue the original straight wainscot above the new shoe rack. This removes
# the exposed edge of the old top and the second, floating set of towels.
donor=base.crop((381,274,470,330))
mask=Image.new("L",donor.size)
ImageDraw.Draw(mask).rectangle((2,3,86,53),fill=255)
cubbies.paste(donor,(290,274),mask.filter(ImageFilter.GaussianBlur(2.4)))
layers={
 "doorway":(column_warp(fit_door),[(474,104),(941,104),(941,302),(891,302),(891,416),(474,418)]),
 "counter":(column_warp(fit_desk),[(896,242),(1191,242),(1193,190),(1297,189),(1311,255),(1311,452),(892,457),(886,428),(894,304)]),
 "cubbies":(cubbies,[(120,210),(248,209),(281,273),(376,273),(389,343),(385,483),(322,541),(306,580),(118,582),(114,500)])
}
for name,(art,shape) in layers.items():
    alpha=Image.new("L",base.size)
    ImageDraw.Draw(alpha).polygon(shape,fill=255)
    alpha=alpha.filter(ImageFilter.GaussianBlur(4.8))
    art.putalpha(alpha)
    file=root/f"entry-scale-{name}.webp"
    art.save(file,"WEBP",quality=95,method=6)
    base.alpha_composite(Image.open(file).convert("RGBA"))
base.convert("RGB").save("/tmp/entry-scale-review.jpg",quality=92)
