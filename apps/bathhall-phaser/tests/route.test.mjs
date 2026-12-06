import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {adaptBathMap,toWorld} from '../src/map.ts';
import {Navigation,advance} from '../src/navigation.ts';
const source=JSON.parse(await readFile(new URL('../public/map.json',import.meta.url),'utf8'));
const m=adaptBathMap(source),nav=new Navigation(m);
test('original room size, walkable entrance, void and baths stay solid',()=>{
  assert.deepEqual([m.width,m.height],[608,464]);
  assert.ok(nav.isWalkable(m.spawn.x,m.spawn.y));
  assert.ok(!nav.isWalkable(13*16,28.5*16));assert.ok(!nav.isWalkable(25*16,28.5*16));
  for(const pool of source.obstacles.filter(r=>r.kind.startsWith('pool-'))){
    assert.ok(!nav.isWalkable((pool.x+pool.w/2)*16,(pool.y+pool.h/2)*16));
  }
});
test('hotel A* routes to all four original inspection viewpoints',()=>{
  for(const v of source.viewpoints){
    const point=toWorld(v,m.tileSize);
    assert.ok(nav.isWalkable(point.x,point.y),v.id);
    const path=nav.findPath(m.spawn,point);
    assert.ok(path.length,v.id);
    let prev=m.spawn;
    for(const next of path){assert.ok(nav.lineClear(prev,next));prev=next;}
    const actor={...m.spawn,facing:1,walkTime:0};
    for(let i=0;path.length&&i<900;i++)advance(actor,path,.016,nav,m.player.speed);
    assert.ok(Math.hypot(actor.x-point.x,actor.y-point.y)<.11,v.id);
  }
});
test('tap inside the main pool stops at a reachable edge',()=>{
  const clicked={x:19*16,y:10*16};
  const path=nav.findPath(m.spawn,clicked);
  const end=path.at(-1);
  assert.ok(end&&nav.isWalkable(end.x,end.y));
  assert.notDeepEqual(end,clicked);
});
