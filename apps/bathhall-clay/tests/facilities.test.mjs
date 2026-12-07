import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {route} from '../src/space.js';
import {createFacilityState,facilityAt,useFacility,facilityMoving,stationBoard,arrivingAt} from '../src/facilities.js';
const byId=id=>JSON.parse(readFileSync(new URL('../public/maps/'+id+'.json',import.meta.url),'utf8'));
test('all new doorways are reachable, with stable opposite-side arrivals',()=>{
 const town=byId('town'),lanes=byId('lanes'),station=byId('station');
 function leg(from,id,to){const s=from.spots.find(s=>s.id===id);assert.ok(s,id);assert.equal(s.room,to);assert.notEqual(route(from,from.spawn,s.at),null,id);}
 leg(town,'lanes-door','lanes');leg(lanes,'road-door','town');
 for(const room of ['pachinko','reuse','office']){
  leg(lanes,room+'-door',room);leg(byId(room),'lanes-door','lanes');
  assert.equal(arrivingAt('lanes',room),room+'-door');
 }
 leg(station,'bus-door','town');assert.equal(arrivingAt('town','station'),'bus-stop');assert.equal(arrivingAt('town','lanes'),'lanes-door');
 assert.ok(town.spots.some(x=>x.id===arrivingAt('town','station')));
});
test('facility effects are local, repeatable, time-limited and properly anchored',()=>{
 for(const [room,id] of [['pachinko','demo'],['reuse','radio'],['office','phone'],['station','departures']]){
  const m=byId(room),p=m.spots.find(s=>s.id===id);assert.ok(p,id);assert.ok(p.fixture?.[0]>0&&p.fixture[0]<1440&&p.fixture[1]>0&&p.fixture[1]<811);
  assert.notEqual(route(m,m.spawn,p.at),null);
  const f=facilityAt(m,p.at),s=createFacilityState();assert.equal(f?.id,room);
  const other=facilityAt({...m,id:'town'},p.at);assert.equal(other,null);
  const t=useFacility(s,f,1000);assert.ok(t);assert.equal(facilityMoving(s,room,1000),true);assert.equal(facilityMoving(s,room,1000+f.duration),false);
  if(room!=='station')assert.notEqual(useFacility(s,f,4100),t);
 }
 assert.ok(stationBoard.find(x=>x[0]==='駅前バス'));
});
