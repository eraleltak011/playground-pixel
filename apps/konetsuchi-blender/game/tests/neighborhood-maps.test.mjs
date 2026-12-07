import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BATH_PASSAGE,passageThreshold} from '../src/bath-passage.js';
import {arrivingAt} from '../src/facilities.js';
import {cast,withCast} from '../src/cast.js';
import {projector,route,walkable} from '../src/space.js';
import {outfitFor} from '../src/outfit.js';
const raw=id=>JSON.parse(readFileSync(new URL(id==='bath'?'../public/map.json':'../public/maps/'+id+'.json',import.meta.url)));
const playable=id=>withCast(raw(id),cast[id]);
function entrance(from,to){
 const m=playable(to),at=m.spots.find(s=>s.id===arrivingAt(to,from));
 assert.ok(at&&walkable(m,...at.at)&&route(m,m.spawn,at.at)!==null,`${from}->${to}`);
 return at;
}
test('walkable hallway physically reaches all eight rooms with exact return locations',()=>{
 const hall=playable('hallway'),p=projector(hall.projection);
 for(const room of Object.keys(BATH_PASSAGE)){
  if(room==='outdoor'){ // reached from the big bath, not the hall
   const bath=JSON.parse(readFileSync(new URL('../public/maps/bath-walk.json',import.meta.url))); // the map rooms.js loads
   assert.equal(bath.spots.find(s=>s.id===arrivingAt('bath','outdoor')).room,'outdoor');
   assert.equal(entrance('bath','outdoor').id,'entry');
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
