import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {STEP_MS,carryOver,pickHeldDirection,snapTapCell} from '../src/walk-input.js';
import {canTraverse,route,walkable} from '../src/space.js';
import {footprintAt} from '../src/object-footprints.js';
import {projector} from '../src/space.js';
const read=file=>JSON.parse(readFileSync(new URL('../public/maps/'+file+'.json',import.meta.url)));
const box={cols:5,rows:5,projection:[[0,0],[1,0],[1,1],[0,1]],blocked:[{rect:[2,0,1,2]}]};
test('the newest held key wins when it is open',()=>{
 assert.deepEqual(pickHeldDirection(box,[1,3],['up','right']),{dir:'right',slide:false});
 assert.equal(pickHeldDirection(box,[1,3],[]),null);
});
test('a diagonal hold slides along a wall instead of stopping',()=>{
 // ↑ then → while a wall is to the right: keep walking up.
 assert.deepEqual(pickHeldDirection(box,[1,1],['up','right']),{dir:'up',slide:true});
 // An opposite older key never takes over.
 assert.deepEqual(pickHeldDirection(box,[1,1],['left','right']),{dir:'right',slide:false});
});
test('held keys a scene does not allow are ignored',()=>{
 const sideOnly=d=>d==='left'||d==='right';
 assert.deepEqual(pickHeldDirection(box,[1,3],['right','up'],sideOnly),{dir:'right',slide:false});
 assert.equal(pickHeldDirection(box,[1,3],['up'],sideOnly),null);
});
test('a tap just inside an obstacle settles on the closest open tile, never further',()=>{
 assert.deepEqual(snapTapCell(box,1.5,3.5),[1,3]);
 assert.deepEqual(snapTapCell(box,2.2,1.5),[1,1]);
 assert.deepEqual(snapTapCell(box,2.8,1.5),[3,1]);
 assert.deepEqual(snapTapCell(box,2.8,1.5,{avoid:[[3,1]]}),[2,2]);
 const walled={...box,blocked:[{rect:[0,0,5,3]}]};
 assert.equal(snapTapCell(walled,2.5,.5),null,'two tiles from the floor is too far');
});
test('overshoot carries into the next tile but is capped',()=>{
 assert.equal(carryOver(STEP_MS-5),0);
 assert.equal(carryOver(STEP_MS+20),20);
 assert.equal(carryOver(STEP_MS*3),STEP_MS*.5);
});
test('taps that project outside the floor (walls, windows, sills) are never corrected',()=>{
 assert.equal(snapTapCell(box,2.5,-.3),null,'wall above the back row');
 assert.equal(snapTapCell(box,-.2,2.5),null,'left wall');
 assert.equal(snapTapCell(box,2.5,5.2),null,'front sill');
 const m=read('changing');
 assert.equal(snapTapCell(m,7.5,-.4),null,'changing room: wall under the shoji');
});
test('bath tubs: the tub rims block the floor they stand on, and the stools and doors stay reachable',()=>{
 const m=read('bath-walk');
 // Blender bath: big blue tub back-left, sunken cold bath on the right, three stools at the wash row.
 for(const t of [[0,0],[5,4],[3,2],[11,5],[13,7],[0,6]])assert.equal(walkable(m,...t),false,'tub or wash row '+t.join(','));
 for(const t of [[6,4],[8,0],[11,3],[1,7],[1,9],[12,8]]){
  assert.equal(walkable(m,...t),true,t.join(','));
  assert.notEqual(route(m,m.spawn,t),null,'reach '+t.join(','));
 }
});
