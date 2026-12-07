import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {route} from '../src/space.js';
import {facilityAt,createFacilityState,useFacility,arrivingAt} from '../src/facilities.js';import {AREA_GROUPS} from '../src/area-picker.js';
const load=id=>JSON.parse(readFileSync(new URL('../public/maps/'+id+'.json',import.meta.url)));
test('21 map shortcuts and 5 camera modes split into four areas',()=>{
 assert.deepEqual(AREA_GROUPS.map(x=>x.label),['県道エリア','銭湯内','中心地','テスト']);
 const ids=AREA_GROUPS.flatMap(g=>g.rooms.map(([id])=>id));assert.equal(ids.length,26);assert.equal(new Set(ids).size,26);
 assert.ok(ids.includes('station')&&ids.includes('mall-food')&&ids.includes('bus')&&ids.includes('lab-center'));
});
test('shopping floors connect in both directions; station entrance remains separate',()=>{
 for(const [id,spot,target] of [['station','mall-door','mall-food'],['mall-food','station-door','station'],['mall-food','stairs-up','mall-style'],['mall-style','stairs-down','mall-food'],['mall-style','stairs-up','mall-books'],['mall-books','stairs-down','mall-style']]){
  const m=load(id),gate=m.spots.find(s=>s.id===spot);
  assert.equal(gate?.room,target,spot);
  assert.notEqual(route(m,m.spawn,gate.at),null);
  const returnSpot=arrivingAt(id,target);if(returnSpot)assert.ok(m.spots.some(s=>s.id===returnSpot));
 }
});
test('bus has independent playable aisle and a destination-dependent exit',()=>{
 const m=load('bus'),exit=m.spots.find(s=>s.id==='alight'),button=m.spots.find(s=>s.id==='stop-button');
 assert.ok(exit&&!exit.room);assert.notEqual(route(m,m.spawn,exit.at),null);
 assert.notEqual(route(m,m.spawn,button.at),null);
 const action=facilityAt(m,button.at);assert.equal(action.place.id,'stop-button');assert.match(useFacility(createFacilityState(),action,0),/ピンポン/);
 for(const area of ['town','station'])assert.ok(load(area).spots.some(s=>s.id===arrivingAt(area,'bus')));
});
