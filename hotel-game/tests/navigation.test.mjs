import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Navigation,advance} from '../src/navigation.ts';
const map=JSON.parse(await readFile(new URL('../maps/lobby.json',import.meta.url),'utf8'));
const nav=new Navigation(map);
function checkPath(from,to){const path=nav.findPath(from,to);assert.ok(path.length,`No path to ${JSON.stringify(to)}`);let at=from;for(const p of path){assert.ok(nav.lineClear(at,p),`Collision on ${JSON.stringify([at,p])}`);at=p;}return path;}
test('spawn and room bounds are valid',()=>{assert.ok(nav.isWalkable(map.spawn.x,map.spawn.y));assert.equal(nav.isWalkable(0,0),false);assert.equal(nav.isWalkable(24,350),false);});
test('every furniture footprint blocks the player',()=>{for(const o of map.objects.filter(o=>o.collision)){const b=o.collision;assert.equal(nav.isWalkable(b.x+b.w/2,b.y+b.h/2),false,o.id);}});
test('paths from entrance reach both sides of the lounge and reception',()=>{for(const to of [{x:80,y:330},{x:330,y:330},{x:184,y:310},{x:440,y:600},{x:70,y:580},{x:360,y:220},{x:240,y:210}])checkPath(map.spawn,to);});
test('tapping furniture snaps to a safe floor position',()=>{for(const o of map.objects.filter(o=>o.collision)){const b=o.collision,path=checkPath(map.spawn,{x:b.x+b.w/2,y:b.y+b.h/2});const end=path.at(-1);assert.ok(nav.isWalkable(end.x,end.y));}});
test('movement follows an entire path without passing through furniture',()=>{const actor={...map.spawn},path=checkPath(actor,{x:80,y:330});let steps=0;while(path.length&&steps++<3000){advance(actor,path,1/60,nav);assert.ok(nav.isWalkable(actor.x,actor.y));}assert.equal(path.length,0);assert.ok(Math.hypot(actor.x-80,actor.y-330)<.2);});
test('changing destination mid-walk remains safe',()=>{const actor={...map.spawn};let path=checkPath(actor,{x:80,y:330});for(let i=0;i<95;i++)advance(actor,path,1/60,nav);path=checkPath(actor,{x:440,y:380});for(let i=0;i<1600&&path.length;i++){advance(actor,path,1/60,nav);assert.ok(nav.isWalkable(actor.x,actor.y));}assert.equal(path.length,0);assert.ok(Math.hypot(actor.x-440,actor.y-380)<.2);});
test('large resume frame cannot teleport a player',()=>{const actor={...map.spawn},path=checkPath(actor,{x:440,y:600});advance(actor,path,20,nav);assert.ok(Math.hypot(actor.x-map.spawn.x,actor.y-map.spawn.y)<=77*.05+.001);});
test('map references complete packed sprite rectangles',async()=>{const atlas=JSON.parse(await readFile(new URL('../public/assets/hotel-atlas.json',import.meta.url),'utf8'));for(const o of map.objects){const f=atlas.frames[o.sprite]?.frame;assert.ok(f,o.sprite);assert.ok(f.x+f.w<=atlas.meta.size.w&&f.y+f.h<=atlas.meta.size.h);}});
