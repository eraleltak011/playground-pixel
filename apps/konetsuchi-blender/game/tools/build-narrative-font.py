"""Generate the game-text subset from an installed Noto Serif CJK JP font."""
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1])
all_text=''.join(f.read_text(encoding='utf-8') for p in [root/'src',root/'public/maps'] for f in p.rglob('*') if f.suffix in {'.json','.js'})
characters={c for c in all_text if ord(c)>=0x3000}|{chr(n) for n in range(32,127)}
font=TTFont(source,fontNumber=0)
options=subset.Options()
options.layout_features=['kern','locl']
ss=subset.Subsetter(options)
ss.populate(text=''.join(sorted(characters)))
ss.subset(font)
for record in font['name'].names:
 if record.nameID in {1,3,4,6,16}:
  name='KonetsuchiNarrativeJP-Regular' if record.nameID==6 else 'Konetsuchi Narrative JP'
  record.string=name.encode(record.getEncoding())
font.flavor='woff'
font.save(root/'src/fonts/konetsuchi-narrative-jp.woff')
