import assert from 'node:assert/strict';
import test from 'node:test';
import {peopleCatalog} from '../src/people.js';
import {cast,withCast} from '../src/cast.js';
import {townfolk,createCrowd} from '../src/townfolk.js';
import {AREA_GROUPS} from '../src/area-picker.js';
import {readFileSync} from 'node:fs';

test('notebook includes all 17 fixed and 6 roaming actors, in actual areas',()=>{
 const {people,groups}=peopleCatalog(cast,AREA_GROUPS,townfolk);
 assert.equal(people.length,23);
 assert.equal(new Set(people.map(p=>p.id)).size,23);
 assert.deepEqual(groups.map(g=>g.id),['road','bathhouse','center']);
 assert.equal(people.filter(p=>!p.walks&&p.art).length,17);
 for(const [room,actors] of Object.entries(townfolk)){
  const map=JSON.parse(readFileSync(new URL('../public/maps/'+room+'.json',import.meta.url)));
  assert.deepEqual(createCrowd(withCast(map,cast[room]),room).people.map(p=>p.bio.id),actors.map(p=>p.id));
  for(const {id,look} of actors){
   const entry=people.find(p=>p.id===id);
   assert.equal(entry.room,room);assert.equal(entry.look,look);assert.equal(entry.area,'road');
   assert.ok(entry.walks&&entry.hint);
  }
 }
});
test('experimental maps and duplicate identities never inflate the notebook count',()=>{
 const twin={id:'keeper',name:'別の番台'};
 const {people}=peopleCatalog({...cast,'lab-top':{id:'lab',name:'テストだけ'}},AREA_GROUPS,{town:[twin,...townfolk.town]});
 assert.equal(people.find(p=>p.id==='keeper').room,'entry');
 assert.equal(people.some(p=>p.id==='lab'),false);
 assert.equal(people.length,19);
});
