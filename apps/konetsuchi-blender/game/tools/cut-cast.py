"""Package one six-slot transparent cast atlas as six Game WebP sprites."""
from collections import deque
from pathlib import Path
from PIL import Image
import sys

p = Image.open(sys.argv[1]).convert('RGBA')
names = sys.argv[2:]
assert len(names)==6
for i,name in enumerate(names):
    x,y=i%3,i//3
    c=p.crop((x*p.width//3,y*p.height//2,(x+1)*p.width//3,(y+1)*p.height//2))
    a=c.getchannel('A')
    w,h=c.size
    ink=bytearray(a.point(lambda v: 1 if v>=55 else 0).tobytes())
    largest=[]
    for s in range(len(ink)):
        if not ink[s]: continue
        ink[s]=0
        q=deque([s]); seen=[s]
        while q:
            j=q.popleft()
            for k in (j-1 if j%w else -1,j+1 if j%w!=w-1 else -1,j-w,j+w):
                if 0<=k<len(ink) and ink[k]:
                    ink[k]=0;q.append(k);seen.append(k)
        if len(seen)>len(largest): largest=seen
    assert len(largest)>3000,name
    mask=Image.new('L',(w,h)); points=mask.load()
    src=a.load()
    # Restore soft antialiasing immediately around the retained silhouette.
    for j in largest:
        X,Y=j%w,j//w
        for dy in (-1,0,1):
            for dx in (-1,0,1):
                if 0<=X+dx<w and 0<=Y+dy<h:
                    points[X+dx,Y+dy]=src[X+dx,Y+dy]
    c.putalpha(mask);c=c.crop(mask.getbbox())
    q=min(200/c.height,144/c.width)
    c=c.resize((round(c.width*q),round(c.height*q)),Image.Resampling.LANCZOS)
    sheet=Image.new('RGBA',(160,220))
    sheet.alpha_composite(c,((160-c.width)//2,214-c.height))
    sheet.save(Path('public/art')/f'npc-{name}.webp',lossless=True,method=6)
