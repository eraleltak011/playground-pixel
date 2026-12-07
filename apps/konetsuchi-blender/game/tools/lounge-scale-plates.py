"""Preserve the lounge plate and export independent low-fixture edits."""
from pathlib import Path
import sys
from PIL import Image,ImageDraw,ImageFilter
art=Path(__file__).resolve().parents[1]/"public/art"
base=Image.open(art/"lounge.webp").convert("RGBA")
master=Image.open(sys.argv[1]).convert("RGBA").resize(base.size,Image.Resampling.LANCZOS)
regions={
 "tea":[(269,128),(444,128),(448,202),(555,207),(557,403),(292,404),(288,280),(264,240)],
 "bench":[(211,295),(286,293),(295,317),(304,366),(298,440),(215,591),(80,591),(80,492),(113,397)]
}
for key,outline in regions.items():
    alpha=Image.new("L",base.size)
    ImageDraw.Draw(alpha).polygon(outline,fill=255)
    pic=master.copy();pic.putalpha(alpha.filter(ImageFilter.GaussianBlur(3.0)))
    file=art/f"lounge-scale-{key}.webp"
    pic.save(file,"WEBP",quality=94,method=6)
    base.alpha_composite(Image.open(file).convert("RGBA"))
base.convert("RGB").save("/tmp/lounge-scale-review.jpg",quality=93)
