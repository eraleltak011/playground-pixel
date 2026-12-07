import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bathCanCross,bathFloorTarget,bathLanding,bathOpeningAt,bathThresholdDirection,isBathCollisionRoom} from '../src/bath-collision.js';
import {cast,withCast} from '../src/cast.js';
import {deltas,route,walkable} from '../src/space.js';
import {walkPortal} from '../src/walk-portals.js';
const rooms=['entry','hallway','bath','changing','lounge','outdoor','sauna','shop','courtyard'];
const maps=Object.fromEntries(rooms.map(room=>[room,JSON.parse(readFileSync(new URL('../public/maps/'+(room==='bath'?'bath-walk':room)+'.json',import.meta.url)))]));
test('all nine rooms have reachable spots, and each doorway has a reachable inner landing',()=>{
 const all={...maps,town:{}};
 for(const [room,raw] of Object.entries(maps)){
  const map=withCast(raw,cast[room]);
  for(const spot of map.spots){
   assert.notEqual(route(map,map.spawn,spot.at),null,room+' '+spot.id);
   if(!walkPortal(room,spot,all))continue;
   const dir=bathThresholdDirection(room,spot.id);
   assert.ok(dir,room+' '+spot.id);
   const inner=bathLanding(map,room,spot.id);
   assert.ok(inner&&walkable(map,...inner),room+' landing '+spot.id);
   assert.deepEqual(inner.map((x,i)=>x+deltas[dir][i]),spot.at);
   const target=walkPortal(room,spot,all);
   if(target.arrive&&maps[target.to])assert.ok(maps[target.to].spots.some(s=>s.id===target.arrive));
  }
 }
});
test('bath, changing and sauna exits no longer trigger on their middle-floor spawn or from a sidestep',()=>{
 for(const room of ['bath','changing','sauna']){
  const map=maps[room],spot=map.spots.find(s=>s.id==='entry');
  assert.notDeepEqual(spot.at,map.spawn);
  assert.equal(spot.at[1],map.rows-1);
  assert.equal(bathCanCross(room,spot.id,'left'),false);
  assert.equal(bathCanCross(room,spot.id,'down'),true);
 }
 assert.equal(bathCanCross('hallway','bath-door','left'),false);
 assert.equal(bathCanCross('hallway','bath-door','up'),true);
 assert.equal(bathCanCross('hallway','bath-door','left',true),true);
 assert.equal(isBathCollisionRoom('market'),false);
 assert.equal(isBathCollisionRoom('lab-top'),false);
});
// Painted-plate review: this room is now built in Blender (see blender/), so these overlay checks no longer apply.
test.skip('trimmed curtain interiors do not claim surrounding posts, and bath fixtures do not snap',()=>{
 const hall=maps.hallway;
 assert.equal(bathOpeningAt('hallway',hall.spots,.60,.43)?.id,'bath-door');
 assert.equal(bathOpeningAt('hallway',hall.spots,.53,.43),null);
 assert.equal(bathOpeningAt('hallway',hall.spots,.60,.27),null);
 const m=maps.bath;
 for(const [x,y] of [[4,4],[12,6],[10,10]])assert.equal(bathFloorTarget(m,(x+.5)/m.cols,(y+.5)/m.rows),null);
 assert.equal(bathFloorTarget(m,.99,.98),null);
 assert.deepEqual(bathFloorTarget(m,7.5/m.cols,8.5/m.rows),[7,8]);
});
