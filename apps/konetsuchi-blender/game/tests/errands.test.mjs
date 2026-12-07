import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ERRANDS,ERRAND_KEY,createErrands} from '../src/errands.js';
import {BATH_PASSAGE,passageThreshold,passageDestinations} from '../src/bath-passage.js';
import {cast,findApproach,withCast} from '../src/cast.js';
import {route} from '../src/space.js';
const storage=(x='{}')=>{let value=x,writes=0;return{getItem:k=>k===ERRAND_KEY?value:null,setItem(k,v){assert.equal(k,ERRAND_KEY);writes++;value=v;},get writes(){return writes;}}};
const map=room=>JSON.parse(readFileSync(new URL(room==='bath'?'../public/map.json':'../public/maps/'+room+'.json',import.meta.url)));
for(const errand of ERRANDS)test(errand.id+' follows only the stated interaction sequence and earns a stamp once',()=>{
 let saved=storage(),state=createErrands(saved);
 const later=errand.steps[1];
 assert.equal(state.advance({room:later.room,actor:later.actor,spot:later.spot}),null);
 assert.equal(saved.writes,0);
 for(const [i,step] of errand.steps.entries()){
  const raw=map(step.room),a=cast[step.room],m=withCast(raw,a);
  if(step.actor){assert.equal(step.actor,a.id);assert.ok(findApproach(m,m.spawn,a));}
  else{const s=m.spots.find(s=>s.id===step.spot);assert.ok(s&&route(m,m.spawn,s.at)!==null);}
  assert.equal(state.advance({room:step.room}),null);
  assert.equal(state.advance({...step,room:'lab-center'}),null);
  const res=state.advance(step);assert.equal(res.line,step.line);
  assert.equal(res.stamp,i+1===errand.steps.length?errand.stamp:null);
  assert.equal(state.advance(step),null);
  state=createErrands(saved);
  assert.equal(state.list().find(x=>x.id===errand.id).progress,i+1);
 }
 assert.equal(saved.writes,errand.steps.length);
 assert.equal(state.list().find(x=>x.id===errand.id).complete,true);
 assert.ok(state.list().filter(x=>x.id!==errand.id).every(q=>q.progress===0));
});
test('blocked or corrupt browser storage does not prevent playing',()=>{
 for(const s of [storage('broken'),storage('{"towels":999,"umbrella":-1,"book":"2"}'),{getItem(){throw Error('no');},setItem(){throw Error('no');}}]){
  const state=createErrands(s);
  assert.ok(state.list().every(q=>q.progress===0));
  assert.ok(state.advance(ERRANDS[0].steps[0]));
 }
});
test('actual bathhouse thresholds are reachable and link every bath area without test-map side effects',()=>{
 const names=Object.keys(BATH_PASSAGE);
 for(const room of names){
  const m=withCast(map(room),cast[room]),s=m.spots.find(s=>s.id===passageThreshold(room));
  assert.ok(s&&route(m,m.spawn,s.at)!==null,room);
  assert.equal(passageDestinations(room).length,1);
  // 露天風呂 opens off the big bath (2026-12 layout); every other area returns to the hall.
  assert.ok(passageDestinations(room).every(([id])=>id===(room==='outdoor'?'bath':'hallway')));
 }
 for(const bad of ['lab-center','town','__proto__'])assert.deepEqual(passageDestinations(bad),[]);
});
