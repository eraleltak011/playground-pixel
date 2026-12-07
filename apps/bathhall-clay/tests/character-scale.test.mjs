import test from 'node:test';
import assert from 'node:assert/strict';
import {cast} from '../src/cast.js';
import {castBounds} from '../src/cast-bounds.js';
import {hitsNpc,npcGeometry,playerAtlasSize} from '../src/character-scale.js';
import {ROOM_ZOOM} from '../src/walk-camera.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('all 17 NPCs match the apparent player height on every regular camera',()=>{
 assert.equal(Object.keys(castBounds).length,17);
 for(const [room,{id}] of Object.entries(cast)){
  assert.ok(castBounds[id],id);
  for(const zoom of Object.values(ROOM_ZOOM)){
   const g=npcGeometry(id,playerAtlasSize({centered:true,zoom}));
   close(g.visible*zoom,214*200/220);
  }
  for(const depth of [0,.5,1]){
   const s=playerAtlasSize({depth});
   assert.equal(s,playerAtlasSize({depth:0}),room);
   close(npcGeometry(id,s).visible,s*200/220);
  }
 }
});
test('NPC silhouettes retain width, soles stay on their own ground anchor, and tapping the head works',()=>{
 const atlas=playerAtlasSize({centered:true,zoom:1.82});
 for(const [id,[left,top,right,sole]] of Object.entries(castBounds)){
  const g=npcGeometry(id,atlas), k=g.height/220;
  close(g.width/g.height,160/220);
  close(g.drawY+sole*k,0);
  close(g.drawY+top*k,-g.visible);
  close(g.right-g.left,(right-left)*k);
  assert.ok(hitsNpc((g.left+g.right)/2,-g.visible,g),id);
  assert.ok(!hitsNpc(g.right+5,-g.visible/2,g),id);
 }
 assert.ok(npcGeometry('keeper',atlas).height<npcGeometry('kouhai',atlas).height);
});
test('side and original lab framing remains separate from ordinary overview',()=>{
 assert.equal(playerAtlasSize({side:true}),128);
 assert.equal(playerAtlasSize({lab:true,depth:0}),105);
 assert.equal(playerAtlasSize({lab:true,depth:1}),162);
});
