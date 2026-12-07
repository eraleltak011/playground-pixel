import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projector,walkable,route} from '../src/space.js';
const cases=[['bath','../public/map.json','../public/art/room.webp'],...['changing','lounge','outdoor','sauna','shop','entry','courtyard','town','market','lanes','home','pachinko','reuse','office','station','mall-food','mall-style','mall-books','bus'].map(k=>[k,'../public/maps/'+k+'.json','../public/art/'+k+'.webp'])];
for(const [slug,file,plate] of cases){
 test(slug+' / 描画データと全見どころに歩けること',()=>{
  const m=JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'));
  const p=projector(m.projection);
  const unit=([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=1&&y>=0&&y<=1;
  const node=(v)=>p.screen((v[0]+.5)/m.cols,(v[1]+.5)/m.rows);
  assert.ok(m.projection.every(unit));assert.ok(unit(node(m.spawn)));assert.ok(walkable(m,...m.spawn));
  assert.ok(m.spots.length>=3);
  assert.equal(new Set(m.spots.map(s=>s.id)).size,m.spots.length);
  for (const s of m.spots){
   assert.ok(unit(node(s.at)),s.id);
   const path=route(m,m.spawn,s.at);
   assert.ok(path!==null,s.id);
   const goal=path.at(-1)??m.spawn;
   assert.deepEqual(goal,s.at);
   assert.ok(route(m,s.at,m.spawn)!==null,s.id+' return');
   assert.ok(path.every(v=>walkable(m,...v)));
  }
  const img=readFileSync(new URL(plate,import.meta.url));
  assert.equal(img.subarray(8,12).toString(),'WEBP');
  assert.ok(img.length>15_000);
  assert.equal(m.water.length>0,slug==='bath'||slug==='outdoor');
  for(const w of m.water){
   assert.ok(w.edge.length>=3&&w.edge.every(unit)&&unit(w.center));
   assert.ok(route(m,m.spawn,w.near)!==null,'water '+w.id);
  }
 });
}
