"""Reposition the two door pulls by pasting only their original hardware."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
art=Path(__file__).resolve().parents[1]/'public/art'
base=Image.open(art/'lanes.webp').convert('RGB')
w,h=base.size

def move_hardware(label, mask, shift, cleanup, removal=None):
    out=Image.new('RGBA',(w,h))
    old=(removal or mask).filter(ImageFilter.GaussianBlur(1.2))
    restored=base.copy()
    for box, src in cleanup:
        fix=base.crop(src)
        assert fix.size==(box[2]-box[0],box[3]-box[1])
        restored.paste(fix,box[:2])
    restore_mask=old
    restore=restored.convert('RGBA')
    restore.putalpha(restore_mask)
    out.alpha_composite(restore)
    obj=base.convert('RGBA')
    obj.putalpha(mask.filter(ImageFilter.GaussianBlur(.65)))
    out.alpha_composite(ImageChops.offset(obj,0,shift))
    out.save(art/('lanes-scale-'+label+'.webp'),lossless=True,method=6)

office=Image.new('L',base.size);od=ImageDraw.Draw(office)
od.ellipse((1107,407,1119,416),fill=255)
od.ellipse((1106,412,1119,426),fill=255)
shadow=Image.new('L',base.size)
ImageDraw.Draw(shadow).ellipse((1101,416,1117,435),fill=140)
office=ImageChops.lighter(shadow,office)
clean=Image.new('L',base.size)
ImageDraw.Draw(clean).rounded_rectangle((1099,404,1121,437),radius=6,fill=255)
move_hardware('office',office,24,[((1097,403,1123,440),(1097,443,1123,480))],clean)
reuse=Image.new('L',base.size);rd=ImageDraw.Draw(reuse)
rd.rounded_rectangle((715,401,720,415),radius=2,fill=255)
rd.rounded_rectangle((721,398,727,418),radius=2,fill=255)
rd.rounded_rectangle((731,398,737,418),radius=2,fill=255)
rd.rounded_rectangle((738,401,743,415),radius=2,fill=255)
move_hardware('reuse',reuse,25,[((711,395,748,423),(711,441,748,469))])
