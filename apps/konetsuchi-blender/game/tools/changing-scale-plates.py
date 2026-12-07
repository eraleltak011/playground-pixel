"""Ship only the two new variants; preserve all other pixels of changing.webp."""
import sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter

art=Path(__file__).resolve().parents[1]/"public/art"
base=Image.open(art/"changing.webp").convert("RGBA")
master=Image.open(sys.argv[1]).convert("RGBA").resize(base.size,Image.Resampling.LANCZOS)
masks={
 "rack":[(82,375),(146,186),(246,186),(244,137),(362,124),(382,145),(382,426),(374,453),(192,641),(86,640)],
 "bench":[(365,414),(440,417),(449,441),(437,506),(396,559),(376,608),(279,608),(277,549),(307,508)]
}
for key,mask in masks.items():
    alpha=Image.new("L",base.size)
    ImageDraw.Draw(alpha).polygon(mask,fill=255)
    plate=master.copy()
    plate.putalpha(alpha.filter(ImageFilter.GaussianBlur(3.0)))
    out=art/f"changing-scale-{key}.webp"
    plate.save(out,"WEBP",quality=94,method=6)
    base.alpha_composite(Image.open(out).convert("RGBA"))
base.convert("RGB").save('/tmp/changing-scale-review.jpg',quality=92)
