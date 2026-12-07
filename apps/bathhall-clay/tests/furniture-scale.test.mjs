import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {cast,withCast} from '../src/cast.js';
import {route} from '../src/space.js';
import {composeFurniture,fixtureMask,fixtures,heightRatio} from '../src/furniture-scale.js';
const room=JSON.parse(readFileSync(new URL('../public/maps/mall-style.json',import.meta.url)));
test('both new check spots and both stair links are reachable without crossing the stylist',()=>{
 const map=withCast(room,cast['mall-style']);
 for(const id of ['scale-shelf','scale-door','stairs-down','stairs-up','mirror']){
  const spot=map.spots.find(s=>s.id===id);assert.ok(route(map,map.spawn,spot.at)?.length>0,id);
 }
 assert.equal(map.spots.find(s=>s.id==='stairs-up').room,'mall-books');
 assert.equal(map.spots.find(s=>s.id==='stairs-down').room,'mall-food');
 for(const f of Object.values(fixtures))assert.ok(existsSync(new URL('../public/'+f.art.slice(2),import.meta.url)));
 assert.ok(heightRatio('shelf')<heightRatio('door'));
 assert.ok(heightRatio('door')>=1.3&&heightRatio('door')<=1.5);
});
test('layers can be selected independently, always preserving native plate dimensions',()=>{
 const base={width:1440,height:811},plates={shelf:{id:'s'},door:{id:'d'}},called=[];
 const sheet={getContext:()=>({drawImage:(art,...args)=>called.push([art,args])})};
 assert.equal(fixtureMask({door:true,shelf:false}),'door');
 assert.equal(composeFurniture(base,plates,{door:false,shelf:false},sheet),base);
 assert.equal(composeFurniture(base,plates,{door:true,shelf:false},sheet),sheet);
 assert.deepEqual(called,[[base,[0,0]],[plates.door,[0,0,1440,811]]]);
});

test('bath review adds only restoration overlays and reachable check locations',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/map.json',import.meta.url))),cast.bath);
 assert.deepEqual(createScaleSettings('bath'),{stool:true,mirror:true});
 assert.deepEqual(createScaleSettings('lab-oblique'),{});
 for(const action of Object.values(scaleProfiles.bath.steps)){
  const spot=map.spots.find(x=>x.id===action.id);assert.ok(route(map,map.spawn,spot.at)?.length);
  if(action.art)assert.ok(existsSync(new URL('../public/'+action.art.slice(2),import.meta.url)));
 }
 assert.equal(map.water.length,2);
});

test('entry review keeps the original keeper and both physical portal tiles',async()=>{
 const {scaleProfiles,createScaleSettings,entryBellAnchor}=await import('../src/furniture-scale.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/entry.json',import.meta.url))),cast.entry);
 assert.deepEqual(cast.entry.at,[8,2]);
 assert.deepEqual(createScaleSettings('entry'),{counter:true,doorway:true,cubbies:true});
 for(const step of Object.values(scaleProfiles.entry.steps)){
  assert.ok(route(map,map.spawn,map.spots.find(s=>s.id===step.id).at)?.length);
  assert.ok(existsSync(new URL('../public/'+step.art.slice(2),import.meta.url)));
 }
 assert.equal(map.spots.find(s=>s.id==='entry').room,'town');
 assert.equal(map.spots.find(s=>s.id==='noren').room,'hallway');
 assert.equal(entryBellAnchor().at(1),310);
 assert.ok(entryBellAnchor({adjusted:true}).at(1)>entryBellAnchor().at(1));
});

test('hall has independent low portals and shelf, while all eight doorway tiles stay functional',async()=>{
 const {createScaleSettings,scaleProfiles,hallwayCurtainHit,hallwayPostcardAnchor}=await import('../src/furniture-scale.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/hallway.json',import.meta.url))),cast.hallway);
 assert.deepEqual(createScaleSettings('hallway'),{thresholds:true,postcards:true});
 for(const step of Object.values(scaleProfiles.hallway.steps)) {
  assert.ok(route(map,map.spawn,map.spots.find(s=>s.id===step.id).at)?.length);
  assert.ok(existsSync(new URL('../public/'+step.art.slice(2),import.meta.url)));
 }
 const links=map.spots.filter(s=>s.room);
 assert.equal(links.length,8);
 for(const s of links)assert.ok(route(map,map.spawn,s.at)!==null);
 for(const id of ['outdoor-door','changing-door','bath-door','lounge-door']){
  const s=links.find(s=>s.id===id);
  assert.deepEqual(hallwayCurtainHit(s,false),s.hit);
  assert.ok(hallwayCurtainHit(s,true)[1]>s.hit[1]);
 }
 assert.deepEqual(hallwayCurtainHit(links.find(s=>s.id==='courtyard-door'),true),links.find(s=>s.id==='courtyard-door').hit);
 assert.ok(hallwayPostcardAnchor(true)[1]>map.spots.find(s=>s.id==='postcards').fixture[1]);
});

test('changing room low furniture preserves the bench obstacle, door approach, and basket tag action',async()=>{
 const {scaleProfiles,createScaleSettings,changingTagAnchor}=await import('../src/furniture-scale.js');
 const {nearProp}=await import('../src/props.js');
 const map=JSON.parse(readFileSync(new URL('../public/maps/changing.json',import.meta.url)));
 assert.deepEqual(createScaleSettings('changing'),{basketRack:true,sittingBench:true});
 for(const step of Object.values(scaleProfiles.changing.steps)){
  assert.ok(route(map,map.spawn,map.spots.find(s=>s.id===step.id).at)!==null);
  if(step.art)assert.ok(existsSync(new URL('../public/'+step.art.slice(2),import.meta.url)));
 }
 assert.deepEqual(map.blocked.find(p=>p.id==='cypress-bench').rect,[2,2,1,9]);
 assert.equal(nearProp('changing',[3,5],map).id,'basket-tag');
 assert.deepEqual(changingTagAnchor(false),[318,373]);
 assert.ok(changingTagAnchor(true)[1]>373);
});
