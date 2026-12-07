import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BATH_PASSAGE,passageThreshold,passageTo} from '../src/bath-passage.js';
import {arrivingAt} from '../src/facilities.js';
import {cast,withCast} from '../src/cast.js';
import {projector,route,walkable} from '../src/space.js';
import {outfitFor} from '../src/outfit.js';
const raw=id=>JSON.parse(readFileSync(new URL(id==='bath'?'../public/maps/bath-walk.json':'../public/maps/'+id+'.json',import.meta.url)));
const playable=id=>withCast(raw(id),cast[id]);
function entrance(from,to){
 const m=playable(to),at=m.spots.find(s=>s.id===arrivingAt(to,from));
 assert.ok(at&&walkable(m,...at.at)&&route(m,m.spawn,at.at)!==null,`${from}->${to}`);
 return at;
}
test('walkable hallway physically reaches all eight rooms with exact return locations',()=>{
 const hall=playable('hallway'),p=projector(hall.projection);
 for(const room of Object.keys(BATH_PASSAGE)){
  const prev=passageTo(room)??'hallway'; // women's side chains 縁側 → 脱衣所 → 大浴場 → 露天/サウナ
  if(prev!=='hallway'){
   const from=JSON.parse(readFileSync(new URL('../public/maps/'+(prev==='bath'?'bath-walk':prev)+'.json',import.meta.url))); // maps rooms.js loads
   assert.equal(from.spots.find(s=>s.id===arrivingAt(prev,room)).room,room,prev+'→'+room);
   assert.equal(entrance(prev,room).id,passageThreshold(room));
   continue;
  }
  const door=entrance(room,'hallway');
  assert.equal(door.room,room);
  assert.equal(entrance('hallway',room).id,passageThreshold(room));
  if(door.hit){
   const [x,y]=p.screen((door.at[0]+.5)/hall.cols,(door.at[1]+.5)/hall.rows);
   assert.ok(x>=door.hit[0]&&x<=door.hit[2]&&y>=door.hit[1]&&y<=door.hit[3]+.03,room);
  }
 }
 assert.equal(raw('entry').spots.find(s=>s.id==='noren').room,'hallway');
 assert.equal(outfitFor('hallway'),'bathwear');
});
test('river joins the end of the backstreet and wears casual clothes',()=>{
 assert.equal(entrance('lanes','river').room,'lanes');
 assert.equal(entrance('river','lanes').room,'river');
 assert.equal(outfitFor('river'),'casual');
});
