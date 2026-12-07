import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {route} from '../src/space.js';
import {createRoadside,roadsideAt,roadmapAction,roadsideMoving,busStops} from '../src/roadside.js';
const town=()=>JSON.parse(readFileSync(new URL('../public/maps/town.json',import.meta.url)));
test('timetable and vending are reachable and scoped to the exact town fixtures',()=>{
 const m=town();for(const id of ['bus-stop','vending']){
  const p=m.spots.find(s=>s.id===id);assert.ok(p,id);
  assert.notEqual(route(m,m.spawn,p.at),null);assert.equal(roadsideAt(m,p.at)?.id,id);
  assert.equal(roadsideAt({...m,id:'market'},p.at),null);
 }
 assert.ok(busStops.every(([, ...times])=>times.every(t=>/^\d{1,2}:\d{2}$/.test(t))));
});
test('vending can be used again but never double-fires the drop',()=>{
 const m=town(),s=createRoadside(), p=roadsideAt(m,m.spots.find(x=>x.id==='vending').at);
 assert.equal(roadsideMoving(s,0),false);assert.match(roadmapAction(s,p,500),/ラムネ/);
 assert.equal(s.cider,true);assert.equal(roadmapAction(s,p,520),'');assert.equal(roadsideMoving(s,800),true);
 assert.equal(roadsideMoving(s,1740),false);assert.match(roadmapAction(s,p,1800),/ラムネ/);
 assert.equal(s.timetable,false);assert.match(roadmapAction(s,{id:'bus-stop'},2000),/時刻表/);assert.equal(s.timetable,true);
});
