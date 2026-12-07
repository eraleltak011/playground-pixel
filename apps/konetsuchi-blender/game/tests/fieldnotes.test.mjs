import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFieldnotes,frameAt,makeSnapshot,motifs} from '../src/fieldnotes.js';
import {walkable,route} from '../src/space.js';
import {cast,withCast} from '../src/cast.js';
const photo='data:image/webp;base64,AAAA';
const maps=Object.fromEntries(motifs.map(m=>[m.room,JSON.parse(readFileSync(new URL('../public/maps/'+m.room+'.json',import.meta.url)))]));
const context=(m,tone=m.tone??'day')=>{
 const map=maps[m.room],cell=map.spots.find(s=>s.id===m.spot).at;
 return {room:m.room,cell,map,ready:true,tone};
};
test('each motif has a real, accessible stop not blocked by NPCs',()=>{
 for(const m of motifs){
  const c=context(m),map=withCast(c.map,cast[m.room]);
  assert.equal(walkable(map,...c.cell),true);assert.ok(route(map,map.spawn,c.cell));
  assert.equal(frameAt(c).motif.id,m.id);
  assert.equal(frameAt({...c,ready:false}),null);
  assert.equal(frameAt({...c,cell:[c.cell[0]+1,c.cell[1]]}),null);
 }
});
test('day and night photos require that state and valid image',()=>{
 const m=motifs[1],n=createFieldnotes();
 assert.equal(frameAt(context(m,'day')).available,false);
 assert.equal(n.capture(context(m,'day'),photo),null);
 assert.equal(n.capture(context(m),'https://example.com/bad'),null);
 assert.equal(n.capture(context(m),'data:image/jpeg;base64,'+'a'.repeat(140000)),null);
 assert.equal(n.count,0);
});
test('duplicate photos replace rather than advance, four correct photos complete and reload safely',()=>{
 const entries=new Map([['konetsuchi-people-met-v1','keep']]);
 const storage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)};
 const n=createFieldnotes(storage), first=motifs[0];
 assert.equal(n.capture(context(first),photo).replaced,false);
 assert.equal(n.capture(context(first),'data:image/webp;base64,BBBB').replaced,true);
 assert.equal(n.count,1);
 for(const m of motifs.slice(1))assert.equal(n.capture(context(m),photo).saved,true);
 const reloaded=createFieldnotes(storage);
 assert.equal(reloaded.done,true);
 assert.equal(reloaded.get(first.id).image,'data:image/webp;base64,BBBB');
 assert.equal(entries.get('konetsuchi-people-met-v1'),'keep');
});
test('browser storage failure still allows a session-only photo',()=>{
 const s={getItem(){return 'broken';},setItem(){throw Error('quota');}};
 const n=createFieldnotes(s);
 assert.equal(n.count,0);
 assert.equal(n.capture(context(motifs[0]),photo).saved,false);
 assert.equal(n.count,1);
 assert.equal(createFieldnotes({getItem:()=>JSON.stringify({'lantern-night':{image:photo,tone:'day'}})}).count,0);
});
test('uses the current composited canvas at thumbnail resolution',()=>{
 const source={width:1440,height:811};
 const sheet={getContext:()=>({drawImage:(image,x,y,w,h)=>assert.deepEqual([image,x,y,w,h],[source,0,0,400,225])}),toDataURL:(type,quality)=>{assert.deepEqual([type,quality],['image/webp',.82]);return photo;}};
 assert.equal(makeSnapshot(source,sheet),photo);
});
