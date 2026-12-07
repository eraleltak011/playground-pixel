import assert from 'node:assert/strict';
import test from 'node:test';
import {mountThresholdScene,passagePose,thresholdStyle} from '../src/threshold-scene.js';
const elt=()=>({dataset:{},style:{setProperty(){}},setAttribute(){},append(){}});
test('portal materials fit the authored spaces and foot travel settles into the destination',()=>{
 assert.equal(thresholdStyle('entry','hallway'),'noren');
 assert.equal(thresholdStyle('town','market'),'glass');
 assert.equal(thresholdStyle('town','lanes'),'lane');
 assert.equal(thresholdStyle('town','station',false),'lantern');
 assert.deepEqual([passagePose('out',0).travel,passagePose('out',1).travel,passagePose('in',0).travel,passagePose('in',1).travel],[0,1,-1,0]);
 assert.notEqual(passagePose('in',.21).pose.row,passagePose('in',.68).pose.row);
});
test('closed midpoint persists during a load and release removes the overlay',async()=>{
 let ms=0;const queue=[],stage=elt();
 stage.ownerDocument={createElement:elt,defaultView:{requestAnimationFrame(fn){queue.push(fn);}}};
 const run=()=>{while(queue.length)queue.shift()(ms+=80);};
 const movie=mountThresholdScene(stage).transition('noren');
 const out=movie.out();assert.equal(stage.dataset.crossing,'entering');run();await out;assert.equal(stage.dataset.crossing,'through');
 const incoming=movie.in();assert.equal(stage.dataset.crossing,'arriving');run();await incoming;
 assert.equal(stage.dataset.crossing,undefined);
 const less=mountThresholdScene(stage,{reduced:()=>true}).transition('glass');await less.out();await less.in();assert.equal(stage.dataset.crossing,undefined);
});
