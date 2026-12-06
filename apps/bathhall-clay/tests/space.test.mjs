import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {projector,walkable,route,nearWalkable,deltas} from '../src/space.js';
const m=JSON.parse(await readFile(new URL('../public/map.json',import.meta.url)));
test('perspective projection maps all floor corners and roundtrips each cell center',()=>{
 const p=projector(m.projection);
 for(const [[u,v],[x,y]] of [[[0,0],m.projection[0]],[[1,0],m.projection[1]],[[1,1],m.projection[2]],[[0,1],m.projection[3]]]){
  const got=p.screen(u,v);assert.ok(Math.abs(got[0]-x)<1e-9&&Math.abs(got[1]-y)<1e-9);
 }
 for(let j=0;j<m.rows;j++)for(let i=0;i<m.cols;i++){
  const [u,v]=[(i+.5)/m.cols,(j+.5)/m.rows],round=p.floor(...p.screen(u,v));
  assert.ok(Math.abs(round[0]-u)<1e-9&&Math.abs(round[1]-v)<1e-9);
 }
});
test('player may reach every hotspot without entering pool or climbing wash furniture',()=>{
 assert.ok(walkable(m,...m.spawn));
 for(const s of m.spots){
  assert.ok(walkable(m,...s.at),s.id);
  const steps=route(m,m.spawn,s.at);assert.ok(steps,s.id);
  [...steps].reduce((prev,v)=>{assert.ok(walkable(m,...v));assert.ok(Object.values(deltas).some(d=>prev[0]+d[0]===v[0]&&prev[1]+d[1]===v[1]));return v;},m.spawn);
 }
 assert.equal(walkable(m,4,5),false);
 assert.equal(walkable(m,11,2),false);
 assert.equal(walkable(m,13,8),false);
});
test('tapping near a pool rim returns a reachable floor tile, not a jump',()=>{
 for(const at of [[5.6,4.2],[10.4,2.2],[12.4,7.6]]){
  const p=nearWalkable(m,m.spawn,...at);
  assert.ok(p&&route(m,m.spawn,p));assert.ok(walkable(m,...p));
 }
});
