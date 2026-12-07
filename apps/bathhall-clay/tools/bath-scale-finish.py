"""Keep the original bath unchanged except for two independent fixture overlays."""
from pathlib import Path
import sys
from PIL import Image,ImageDraw,ImageFilter

root=Path(__file__).resolve().parents[1]/"public/art"
base=Image.open(root/"room.webp").convert("RGBA")
master=Image.open(sys.argv[1]).convert("RGBA").resize(base.size,Image.Resampling.LANCZOS)
def make(name,polygons):
    mask=Image.new("L",base.size)
    d=ImageDraw.Draw(mask)
    for poly in polygons: d.polygon(poly,fill=255)
    result=master.copy();result.putalpha(mask.filter(ImageFilter.GaussianBlur(2.25)))
    filename=root/f"bath-scale-{name}.webp"
    result.save(filename,"WEBP",quality=94,method=6)
    return Image.open(filename).convert("RGBA")
stools=[
 [(1045,383),(1092,383),(1119,401),(1119,431),(1103,458),(1054,457),(1046,440)],
 [(1089,423),(1136,417),(1163,437),(1165,474),(1144,494),(1091,491),(1083,477)],
 [(1124,459),(1171,454),(1203,480),(1201,514),(1183,535),(1130,537),(1117,517)],
 [(1161,507),(1214,508),(1247,525),(1243,555),(1214,567),(1210,591),(1173,599),(1155,573)],
]
mirrors=[
 [(1158,268),(1180,254),(1200,278),(1206,326),(1202,368),(1170,360),(1160,337)],
 [(1204,304),(1226,287),(1250,319),(1252,364),(1251,417),(1219,402),(1203,378)],
 [(1253,351),(1279,333),(1306,370),(1316,418),(1311,468),(1270,458),(1255,431)],
 [(1311,403),(1341,389),(1370,426),(1375,482),(1373,536),(1331,533),(1317,508)],
]
for key,mask in [('stool',stools),('mirror',mirrors)]:
    base.alpha_composite(make(key,mask))
base.convert("RGB").save('/tmp/bath-scale-review.jpg',quality=91)
