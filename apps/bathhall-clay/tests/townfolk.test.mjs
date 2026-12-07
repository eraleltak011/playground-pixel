import {readFileSync,existsSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {cast,withCast} from '../src/cast.js';
import {route,walkable} from '../src/space.js';
import {appearance,createCrowd,nearTownfolk,parts,tickCrowd,tileKey,townfolk} from '../src/townfolk.js';
const load=room=>withCast(JSON.parse(readFileSync(new URL('../public/maps/'+room+'.json',import.meta.url))),cast[room]);
test('face, hair, outfit and skin combine independently of gender, and all layers exist',()=>{
 for(const [kind,choices] of Object.entries(parts)){
  if(kind==='gender')continue;
  for(const id of Object.keys(choices)){
   const pattern=[kind+'-'+id,...(kind==='hair'?['back-'+id]:[])];
   for(const file of pattern)assert.ok(existsSync(new URL('../public/art/townfolk/'+file+'.webp',import.meta.url)),file);
  }
 }
 for(const gender of Object.keys(parts.gender))assert.deepEqual(appearance({gender,skin:'warm',face:'glasses',hair:'silver',wear:'cardigan'}),{gender,skin:'warm',face:'glasses',hair:'silver',wear:'cardigan'});
 assert.notEqual(appearance({wear:'missing'}).wear,'missing');
});
for(const room of Object.keys(townfolk))test(room+' has two walkers, real stops, no crossing traffic reservations, no door obstruction',()=>{
 const map=load(room),crowd=createCrowd(map,room);
 assert.equal(crowd.people.length,2);
 for(const p of crowd.people){
  for(const where of [...p.bio.steps,...p.bio.night]){
   assert.ok(walkable(crowd.map,...where));assert.ok(route(crowd.map,p.cell,where));
  }
 }
 const trace=new Map(crowd.people.map(p=>[p.bio.id,new Set()]));
 for(let time=0;time<55000;time+=40){
  tickCrowd(crowd,40,{tone:time<25000?'day':'night',avoid:[map.spawn]});
  const seen=new Set();
  for(const p of crowd.people){
   trace.get(p.bio.id).add(tileKey(p.cell));
   for(const q of [p.cell,p.walk?.to].filter(Boolean)){
    assert.ok(walkable(crowd.map,...q));assert.ok(!seen.has(tileKey(q)));seen.add(tileKey(q));
   }
  }
 }
 for(const p of crowd.people){
  assert.ok(trace.get(p.bio.id).size>7);assert.ok(p.stops>=5);assert.equal(p.tone,'night');
 }
});
test('a stopped guest gives way to real player movement without turning into an obstacle',()=>{
 const map=load('town'),crowd=createCrowd(map,'town'),p=crowd.people[0];
 const before=p.cell;
 assert.equal(tickCrowd(crowd,16,{paused:true,avoid:[before]}),false);
 assert.equal(p.walk,null);
 assert.equal(nearTownfolk(crowd,[before[0]+1,before[1]]),p);
 assert.equal(tickCrowd(crowd,16,{avoid:[before]}),true);
 assert.notDeepEqual(p.walk.to,before);
 assert.ok(route(map,map.spawn,before));
});
