import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cast,withCast,beside,findApproach} from '../src/cast.js';
import {walkable,route} from '../src/space.js';
test('NPC stands on valid floor, but does not block any existing route',()=>{
 for(const [slug,who] of Object.entries(cast)){
  const raw=JSON.parse(readFileSync(new URL(slug==='bath'?'../public/map.json':'../public/maps/'+slug+'.json',import.meta.url),'utf8'));
  assert.ok(walkable(raw,...who.at),slug);
  const m=withCast(raw,who);assert.ok(!walkable(m,...who.at));
  for(const spot of m.spots)assert.ok(route(m,m.spawn,spot.at)!==null,slug+':'+spot.id);
  const a=findApproach(m,m.spawn,who);assert.ok(a&&beside(who,a)&&route(m,m.spawn,a)!==null,slug);
 }
});
