"""Cook layers for common 160×220, 200px crown-to-sole townsfolk."""
from pathlib import Path
from PIL import Image, ImageDraw
from random import Random

root = Path(__file__).resolve().parents[1] / "public/art"
folder = root / "townfolk"
folder.mkdir(exist_ok=True)
S = 2
W, H = 160*S, 220*S
seed = Random(801)
blank = lambda: Image.new("RGBA", (W,H))
def mix(a,b,k):
    return tuple(round(x+(y-x)*k) for x,y in zip(a,b))
def oval(x,y,a,b):
    return tuple(round(v*S) for v in (x-a,y-b,x+a,y+b))
def sculpt(canvas,x,y,a,b,color,rough=4):
    box=oval(x,y,a,b)
    w,h=box[2]-box[0]+1,box[3]-box[1]+1
    piece=Image.new("RGBA",(w,h))
    px=piece.load()
    for j in range(h):
        v=(j-h/2)/(h/2)
        for i in range(w):
            u=(i-w/2)/(w/2); q=u*u+v*v
            if q>=1: continue
            light=.48-.23*u-.36*v+.16*(1-q)
            col=mix(tuple(max(0,c-41) for c in color),tuple(min(255,c+24) for c in color),max(0,min(1,light)))
            n=seed.randint(-rough,rough)
            px[i,j]=tuple(max(0,min(255,c+n)) for c in col)+(min(255,round((1-q)*135*min(a,b))),)
    canvas.alpha_composite(piece,box[:2])
def save(id,im):
    im.resize((160,220),Image.Resampling.LANCZOS).save(folder / f"{id}.webp","WEBP",quality=92,method=6)
def line(im, pts, col, width):
    draw=ImageDraw.Draw(im)
    draw.line([(round(x*S),round(y*S)) for x,y in pts],fill=col,width=round(width*S),joint="curve")
skins={"peach":(221,160,117),"honey":(192,126,81),"warm":(153,95,65),"rose":(227,166,151)}
for name,color in skins.items():
    im=blank()
    for x in (48,112): sculpt(im,x,71,7,10,color)
    sculpt(im,80,95,9,9,color)
    sculpt(im,80,65,31,34,color)
    sculpt(im,80,73,5,5,mix(color,(236,158,120),.32))
    save("skin-"+name,im)
for name in ["gentle","keen","glasses"]:
    im=blank()
    for x in (66,94):
        sculpt(im,x,65,2.7 if name=="keen" else 3.2,4.8 if name=="keen" else 4.1,(48,28,23),2)
        sculpt(im,x-.8,63.7,.8,1.1,(252,236,200),0)
        slope=(2 if x<80 else -2) if name=="keen" else 0
        line(im,[(x-5,55+slope),(x,53),(x+4,54-slope)],(81,51,36,241),2.25)
        sculpt(im,x+(6 if x>80 else -6),77,5,2.9,(208,91,79),2)
    line(im,[(75,81),(78,84),(81,85),(85,83)],(110,50,40,245),1.7)
    if name=="glasses":
        d=ImageDraw.Draw(im)
        for x in (66,94): d.ellipse(oval(x,66,11,9),outline=(95,58,36,248),width=round(2.2*S))
        line(im,[(77,65),(80,64),(83,65)],(95,58,36,255),2)
    save("face-"+name,im)
colors={"crop":(62,43,37),"bob":(108,70,50),"curls":(71,47,42),"silver":(128,120,117)}
for name,color in colors.items():
    im=blank()
    sculpt(im,80,43,34,29,color)
    lengths={"crop":68,"bob":87,"curls":79,"silver":71}
    y=lengths[name]
    for x in (48,112): sculpt(im,x,(y+45)/2,9,(y-40)/2,color)
    if name=="curls":
        for x,cy,a,b in [(54,40,13,14),(69,30,13,16),(87,31,13,16),(103,40,13,14),(111,53,10,12),(47,57,10,12)]:
            sculpt(im,x,cy,a,b,color)
    elif name=="bob":
        sculpt(im,65,39,24,10,color)
        sculpt(im,100,43,15,14,color)
    elif name=="silver":
        for x,cy in [(53,43),(63,34),(75,31),(87,31),(99,37),(108,45)]:
            sculpt(im,x,cy,7,15,color)
    else:
        sculpt(im,57,36,12,13,color)
        sculpt(im,71,29,14,15,color)
        sculpt(im,91,36,16,13,color)
    save("hair-"+name,im)
    # Rear cap covers facial features, with the same outside shape.
    sculpt(im,80,58 if name=="crop" else 63,33,31,color)
    for x in (60,74,88,101): sculpt(im,x,62,9,29,color,3)
    save("back-"+name,im)
garments={
 "coat":("rider",94,None), "cardigan":("stylist",95,None),
 "vest":("curator",89,None),"workshirt":("farmer",91,None),
}
for name,(src,start,_) in garments.items():
    im=blank()
    with Image.open(root / f"npc-{src}.webp").convert("RGBA") as art:
        body=art.crop((0,start,160,214)).resize((W,(214-91)*S),Image.Resampling.LANCZOS)
    alpha=body.getchannel("A")
    fade=Image.new("L",body.size)
    fd=ImageDraw.Draw(fade)
    for y in range(body.height):
        fd.line((0,y,W,y),fill=min(255,y*32))
    from PIL import ImageChops
    body.putalpha(ImageChops.multiply(alpha,fade))
    im.alpha_composite(body,(0,91*S))
    save("wear-"+name,im)
    edge,hand_start={"coat":(51,136),"cardigan":(52,140),"vest":(52,124),"workshirt":(47,131)}[name]
    # Only recolor exposed skin at the wrists, leaving garment texture alone.
    for skin in ("honey","warm","rose"):
        tone=skins[skin]
        changed=im.copy(); px=changed.load()
        for y in range(hand_start*S,158*S):
            for x in range(W):
                if edge*S<=x<(160-edge)*S: continue
                r,g,b,a=px[x,y]
                if not a: continue
                weight=max(0,min(1,(g-b-16)/15,(r-g-18)/17,(r-80)/55))
                delta=tuple(round((v-u)*weight) for v,u in zip(tone,skins["peach"]))
                px[x,y]=tuple(max(0,min(255,c+d)) for c,d in zip((r,g,b),delta))+(a,)
        save("wear-"+name+"-"+skin,changed)

# These right-facing masters are newly modeled, not squeezed frontal heads.
# The left view is a mirror of these profiles. Keep the shared sole at y=214.
for name,color in skins.items():
    im=blank()
    sculpt(im,81,93,9,11,color)
    sculpt(im,79,63,29,34,color)
    sculpt(im,97,74,18,19,color)
    sculpt(im,110,70,8,4.6,color)
    sculpt(im,112,67,5.8,4.4,mix(color,(246,175,130),.25))
    save("side-skin-"+name,im)
    hand=blank()
    sculpt(hand,77,148,7.5,9.5,color)
    save("side-hand-"+name,hand)

for name,color in colors.items():
    im=blank()
    sculpt(im,71,43,27,29,color)
    sculpt(im,85,32,22,18,color)
    if name=="bob":
        sculpt(im,56,66,14,25,color)
        sculpt(im,67,47,22,18,color)
        sculpt(im,91,44,19,10,color)
    elif name=="curls":
        for x,y,a,b in [(51,50,11,13),(54,66,12,12),(57,35,14,13),(73,29,14,15),(91,32,15,15),(101,44,11,10)]:
            sculpt(im,x,y,a,b,color)
    elif name=="silver":
        for x,y in [(52,52),(59,41),(67,34),(77,31),(87,31),(97,35)]:
            sculpt(im,x,y,7,13,color)
    else:
        sculpt(im,52,61,9,13,color)
        sculpt(im,66,31,15,17,color)
        sculpt(im,90,36,17,13,color)
    save("side-hair-"+name,im)

for name in skins:
    color=skins[name]
    im=blank()
    sculpt(im,69,65,7,9,color)
    sculpt(im,69,65,3,4.1,mix(color,(159,77,63),.28))
    save("side-ear-"+name,im)

for name in ("gentle","keen","glasses"):
    im=blank()
    sculpt(im,98,63,2.7,4.1,(48,28,23),2)
    sculpt(im,97.2,61.5,.8,1.1,(252,236,200),0)
    line(im,[(94,54),(98,52 if name=="keen" else 53),(102,54)],(81,51,36,241),2)
    sculpt(im,95,76,5,2.6,(213,102,83),2)
    line(im,[(102,81),(106,83),(109,81)],(110,50,40,245),1.65)
    if name=="glasses":
        ImageDraw.Draw(im).ellipse(oval(99,64,8.4,8.5),outline=(95,58,36,248),width=round(2*S))
        line(im,[(91,61),(76,62),(73,64)],(95,58,36,255),1.7)
    save("side-face-"+name,im)

palette={"coat":((64,66,90),(158,101,60),(65,56,48)),
         "cardigan":((147,113,155),(95,110,78),(222,203,175)),
         "vest":((89,76,69),(175,149,111),(106,79,59)),
         "workshirt":((120,140,145),(111,94,80),(84,83,76))}
for name,(fabric,pants,leather) in palette.items():
    torso=blank()
    sculpt(torso,80,144,18,30,fabric)
    sculpt(torso,81,117,22,27,fabric)
    if name=="coat":
        sculpt(torso,82,99,18,8,(187,109,52))
        sculpt(torso,98,112,5.2,16,(173,101,60))
        for x in range(95,102,2):
            line(torso,[(x,118),(x,127+(x%3))],(221,145,83,245),1)
        sculpt(torso,94,143,3.2,3.4,(176,141,102))
        line(torso,[(70,151),(83,153),(91,153)],(46,43,58,220),1.8)
    if name=="vest":
        line(torso,[(97,102),(99,132),(95,151)],(180,105,68,215),5)
        line(torso,[(82,137),(90,136),(90,149),(82,151),(82,137)],(58,47,44,215),1.5)
        sculpt(torso,94,111,3.8,3.8,(214,147,65))
    if name=="workshirt":
        line(torso,[(90,98),(96,102),(93,111)],(216,198,156,235),5)
        line(torso,[(93,117),(97,119),(96,128),(91,128)],(91,112,117,230),1.7)
        line(torso,[(70,153),(97,153)],(104,83,65,230),2.5)
    if name=="cardigan":
        line(torso,[(93,99),(99,110),(99,137)],(197,161,196,220),3)
        for x in range(68,97,3):
            line(torso,[(x,158),(x,163)],(119,88,128,190),1)
        for y in (118,131,145):
            sculpt(torso,96,y,2,2,(96,73,88))
    # The arm and its hand align so they can swing together around the shoulder.
    sleeve=blank()
    sculpt(sleeve,75,121,9,22,fabric)
    sculpt(sleeve,77,139,8,6.5,mix(fabric,(222,195,157),.14))
    save("side-sleeve-"+name,sleeve)
    save("side-wear-"+name,torso)
    for side in ("far","near"):
        far=side=="far"
        leg=blank()
        shift=-5 if far else 4
        cloth=mix(pants,(53,44,39),.27) if far else pants
        sole=mix(leather,(58,47,40),.26) if far else leather
        sculpt(leg,78+shift,178,9,27,cloth)
        sculpt(leg,83+shift,205,15,8,sole)
        line(leg,[(74+shift,210),(91+shift,211)],mix(sole,(50,43,38),.35)+(243,),2)
        save("side-"+side+"-"+name,leg)
