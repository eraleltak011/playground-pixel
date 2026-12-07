"""Move the clay stop button along the same handrail without touching the aisle."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
art=Path(__file__).resolve().parents[1]/'public/art'
base=Image.open(art/'bus.webp').convert('RGBA')
out=Image.new('RGBA',base.size)
restore=base.copy()
# Pole is straight: sample its clean area immediately above the old button.
restore.paste(base.crop((938,247,975,298)),(938,289))
# Continue the adjacent glass/green trim across the sides of the original housing.
restore.paste(base.crop((925,290,936,342)),(938,290))
restore.paste(base.crop((973,290,979,342)),(969,290))
clean=Image.new('L',base.size)
ImageDraw.Draw(clean).rounded_rectangle((939,290,973,341),radius=8,fill=255)
restore.putalpha(clean.filter(ImageFilter.GaussianBlur(1.1)))
out.alpha_composite(restore)
alpha=Image.new('L',base.size)
ImageDraw.Draw(alpha).rounded_rectangle((941,292,969,339),radius=8,fill=255)
button=base.copy()
button.putalpha(alpha.filter(ImageFilter.GaussianBlur(.8)))
out.alpha_composite(button.crop((938,289,973,342)),(938,415))
out.save(art/'bus-scale-stop.webp',lossless=True,method=6)
