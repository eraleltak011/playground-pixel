import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {walkPortal,walkPortalAt} from '../src/walk-portals.js';
import {AREA_GROUPS} from '../src/area-picker.js';
const maps=Object.fromEntries(AREA_GROUPS.filter(g=>g.id!=='test').flatMap(g=>g.rooms).map(([room])=>[room,JSON.parse(readFileSync(new URL('../public/maps/'+(room==='bath'?'bath-walk':room)+'.json',import.meta.url)))]));
const at=(room,id)=>maps[room].spots.find(s=>s.id===id);
test('authored gateways and bath entry thresholds work both ways without new collisions',()=>{
 assert.deepEqual(walkPortalAt('town',maps.town.spots,[23,5],maps),{to:'lanes',arrive:'road-door'});
 assert.deepEqual(walkPortalAt('lanes',maps.lanes.spots,[0,8],maps),{to:'town',arrive:'lanes-door'});
 // women's side: 縁側 → 脱衣所 → 大浴場 (2026-12 layout)
 assert.deepEqual(walkPortal('hallway',at('hallway','bath-door'),maps),{to:'changing',arrive:'entry'});
 assert.deepEqual(walkPortal('bath',at('bath','entry'),maps),{to:'changing',arrive:'bath-door'});
 assert.deepEqual(walkPortal('mall-food',at('mall-food','stairs-up'),maps),{to:'mall-style',arrive:'stairs-down'});
 for(const [room,m] of Object.entries(maps))for(const spot of m.spots){
  const next=walkPortal(room,spot,maps);
  if(next?.arrive)assert.ok(at(next.to,next.arrive),room+'→'+next.to+': '+next.arrive);
 }
});
test('boarding, alighting and experiments deliberately do not trigger walking portals',()=>{
 assert.equal(walkPortal('town',at('town','bus-stop'),maps),null);
 assert.equal(walkPortal('station',at('station','bus-door'),maps),null);
 assert.equal(walkPortal('bus',at('bus','alight'),maps),null);
 assert.equal(walkPortal('lab-top',{room:'bath'},maps),null);
 assert.equal(walkPortalAt('town',maps.town.spots,[0,0],maps),null);
});
