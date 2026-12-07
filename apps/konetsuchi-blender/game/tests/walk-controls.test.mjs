import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createWalkControls,keyDirection} from '../src/walk-controls.js';
import {bathTapTarget} from '../src/tap-target.js';
import {projector} from '../src/space.js';
import {rooms} from '../src/rooms.js';
test('arrow keys and WASD (any case) map to directions',()=>{
 assert.equal(keyDirection('ArrowUp'),'up');assert.equal(keyDirection('a'),'left');
 assert.equal(keyDirection('D'),'right');assert.equal(keyDirection('q'),null);
});
test('a press while standing steps at once; repeats of a held key are ignored',()=>{
 const c=createWalkControls();
 assert.equal(c.press('KeyW','up'),true);
 assert.equal(c.press('KeyW','up'),false);
 assert.deepEqual(c.next(),{held:['up']});
 c.release('KeyW');assert.equal(c.next(),null);assert.equal(c.active,false);
});
test('a quick tap during a step is walked after it',()=>{
 let moving=true;const c=createWalkControls({moving:()=>moving});
 assert.equal(c.press('ArrowLeft','left'),false);c.release('ArrowLeft');
 assert.equal(c.active,true);
 assert.deepEqual(c.next(),{tap:'left'});assert.equal(c.next(),null);
});
test('review ③: holding ↑ and tapping → turns right once, then keeps going up',()=>{
 let moving=false;const c=createWalkControls({moving:()=>moving});
 c.press('ArrowUp','up');moving=true;
 c.press('ArrowRight','right');c.release('ArrowRight');
 assert.deepEqual(c.next(),{tap:'right'});
 assert.deepEqual(c.next(),{held:['up']});
});
test('a mid-step press that is still held is just the newest held key',()=>{
 let moving=false;const c=createWalkControls({moving:()=>moving});
 c.press('ArrowUp','up');moving=true;c.press('ArrowRight','right');
 assert.deepEqual(c.next(),{held:['up','right']});
});
test('clear drops held keys and a buffered tap',()=>{
 const c=createWalkControls({moving:()=>true});c.press('p1','down');c.clear();
 assert.equal(c.active,false);assert.equal(c.next(),null);
});
const load=f=>JSON.parse(readFileSync(new URL('../public/maps/'+f+'.json',import.meta.url)));
const setup=(room,file)=>{const map=load(file);return {map,room,rooms,floor:projector(map.projection).floor,cell:map.spawn};};
test('bath taps: water and walls are ignored, floor walks, the door under you crosses',()=>{
 const bath=setup('bath','bath-walk');
 assert.equal(bathTapTarget({...bath,x:.25,y:.5}),null,'blue tub water');
 assert.equal(bathTapTarget({...bath,x:.5,y:.1}),null,'garden window');
 assert.deepEqual(bathTapTarget({...bath,x:.5,y:.6})?.to?.length,2,'floor');
 const changing=setup('changing','changing');
 assert.equal(bathTapTarget({...changing,x:.3,y:.4}),null,'review ②: wall under the shoji'); // the middle is now the bath door
 const door=changing.map.spots.find(s=>s.id==='entry');
 const out=bathTapTarget({...changing,cell:door.at,x:.48,y:.8});
 assert.equal(out?.cross,true,'tap the doorway you stand on to leave');
});
