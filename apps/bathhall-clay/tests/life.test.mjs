import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cast,castLine,castPose} from '../src/cast.js';
import {AREA_GROUPS} from '../src/area-picker.js';
import {paintBathLife} from '../src/life-bath.js';
import {paintRoadLife} from '../src/life-road.js';
import {paintCenterLife} from '../src/life-center.js';
const effects={road:paintRoadLife,bathhouse:paintBathLife,center:paintCenterLife};

function render(paint,room,t,night){
 let depth=0,drawing=0,trace=[];
 const g=new Proxy({},{
  get(_ctx,key){return (...nums)=>{
   assert.ok(nums.every(x=>typeof x!=='number'||Number.isFinite(x)));
   if(key==='save')depth++;
   if(key==='restore')assert.ok(--depth>=0);
   if(['fill','stroke','fillRect','strokeRect'].includes(key))drawing++;
   trace.push([key,nums]);
   if(String(key).startsWith('create'))return {addColorStop(...args){trace.push(args);}};
  };},
  set(_ctx,key,value){trace.push([key,value]);return true;}
 });
 paint(g,room,720,405,t,{night});
 assert.equal(depth,0,room);
 return {drawing,trace};
}
for(const group of AREA_GROUPS.filter(g=>effects[g.id])){
 for(const [room] of group.rooms.filter(([id])=>!['hallway','river'].includes(id)))test(room+' motion is local, changes over time, and restores canvas state',()=>{
  const states=[.13,1.07,2.62,4.33,7.41].map(t=>render(effects[group.id],room,t,false));
  assert.ok(states.some(s=>s.drawing>0));
  assert.ok(states.some(s=>JSON.stringify(s.trace)!==JSON.stringify(states[0].trace)));
  assert.ok(render(effects[group.id],room,2.62,true).drawing>0);
 });
}
test('14 added actors use original sprite files and location-specific day and night lines',()=>{
 const fresh=Object.values(cast).filter(x=>x.nightLine);
 assert.equal(fresh.length,14);
 assert.equal(new Set(fresh.map(x=>x.id)).size,14);
 for(const a of fresh){
  const file=readFileSync(new URL('../public/'+a.art.slice(2),import.meta.url));
  assert.equal(file.toString('ascii',8,12),'WEBP');
  assert.notEqual(castLine(a),castLine(a,true));
 }
});
test('idle and greeting move without displacing the NPC anchor; reduced motion suppresses both',()=>{
 const a=cast.market;
 assert.notDeepEqual(castPose(a,3),castPose(a,4));
 assert.ok(castPose(a,3.4,{greeting:3}).lean>castPose(a,3.4).lean+.04);
 assert.deepEqual(castPose(a,3.4,{greeting:3,active:false}),{lean:0,breathe:1});
 assert.deepEqual(castPose(a,4,{greeting:3}),castPose(a,4));
});
