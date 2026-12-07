"""Reposition the notice house without deforming the shoreline."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
art=Path(__file__).resolve().parents[1]/'public/art'
im=Image.open(art/'river.webp').convert('RGB')
base=np.asarray(im)
h,w=base.shape[:2]
coords=[(202,222),(304,221),(310,228),(309,233),(322,254),(323,260),
        (320,265),(307,266),(307,331),(303,335),(220,338),(208,334),
        (205,331),(205,268),(190,267),(186,262),(202,236)]
mask=Image.new('L',(w,h));ImageDraw.Draw(mask).polygon(coords,fill=255)
rebuild=Image.new('L',(w,h));ImageDraw.Draw(rebuild).polygon(coords,fill=255)
rebuild=rebuild.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.6))
background=np.zeros((h,w,4),dtype=np.uint8)
bounds=rebuild.getbbox()
for x in range(bounds[0],bounds[2]):
 background[bounds[1]:bounds[3],x,:3]=base[bounds[1]:bounds[3],334+x-bounds[0],:]
background[:,:,3]=np.asarray(rebuild)
out=Image.fromarray(background)
box=im.convert('RGBA');box.putalpha(mask.filter(ImageFilter.GaussianBlur(.9)))
out.alpha_composite(box.crop((179,215,330,342)),(179,249))
out.save(art/'river-scale-notice.webp',lossless=True,method=6)
