import test from 'node:test';
import assert from 'node:assert/strict';
import {cast} from '../src/cast.js';
import {townfolk} from '../src/townfolk.js';
import {gestures,residentGesture,paintGestureProp} from '../src/resident-gestures.js';

test('each established NPC and itinerant guest has a named, distinct action',()=>{
 const ids=[...Object.values(cast),...Object.values(townfolk).flat()].map(p=>p.id);
 assert.equal(ids.length,23);
 assert.deepEqual(new Set(ids),new Set(Object.keys(gestures)));
 assert.equal(new Set(ids.map(id=>gestures[id].label)).size,23);
 for(const id of ids) {
  const a=residentGesture(id,2+gestures[id].duration*.57,{invoked:2,onlyManual:true});
  assert.ok(a&&[a.dx,a.dy,a.alpha,a.turn,a.lean,a.spread,a.compress].every(Number.isFinite),id);
  assert.equal(residentGesture(id,10,{invoked:2,onlyManual:true}),null);
  assert.equal(residentGesture(id,22,{active:false}),null);
  assert.equal(residentGesture(id,2.2,{invoked:2,walking:true}),null);
  assert.deepEqual(residentGesture(id,2.2,{invoked:2,active:false}),residentGesture(id,2.4,{invoked:2,active:false}));
 }
});
test('character actions use distinct paths, and keeper stays grounded without a prop',()=>{
 const keeper=residentGesture('keeper',.7,{invoked:0});
 assert.equal(keeper.spec.prop,'none');
 assert.equal(keeper.dx,0);assert.equal(keeper.dy,0);assert.ok(keeper.lean>0);
 const compare=id=>residentGesture(id,.9,{invoked:0});
 assert.notEqual(compare('nobu').spec.prop,compare('bookseller').spec.prop);
 assert.ok(compare('farmer').dy<compare('bookseller').dy-20);
 assert.ok(compare('stylist').spread>1.19);
 assert.notEqual(compare('kouhai').spec.prop,compare('senpai').spec.prop);
});
test('all props draw with valid geometry and restore canvas state',()=>{
 for(const [id,spec] of Object.entries(gestures)){
  const pose=residentGesture(id,spec.duration*.52,{invoked:0});
  let pushed=0,calls=0;
  const g=new Proxy({globalAlpha:1},{
   get(target,key){
    if(Object.hasOwn(target,key))return target[key];
    if(key==='createLinearGradient')return ()=>({addColorStop(){}});
    return (...args)=>{
     assert.ok(args.every(a=>typeof a!=='number'||Number.isFinite(a)),id);
     if(key==='save')pushed++;
     if(key==='restore')assert.ok(--pushed>=0,id);
     calls++;
    };
   }
  });
  paintGestureProp(g,pose,{scale:.8,flip:-1});
  assert.equal(pushed,0,id);
  assert.equal(calls>0,spec.prop!=='none',id);
 }
});
