import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {route,walkable} from '../src/space.js';
import {cast,withCast} from '../src/cast.js';
import {rooms as table} from '../src/rooms.js';
// Every room the game can open, with the map it really loads and its shopkeeper.
const rooms=Object.entries(table).map(([slug,{map}])=>({slug,map}));
const load=({slug,map})=>withCast(JSON.parse(readFileSync(new URL('../public/'+map,import.meta.url))),cast[slug]);
test('every room is found',()=>assert.ok(rooms.length>=21,String(rooms.length)));
for(const r of rooms)test(r.slug+': no walkable tile is cut off, and every spot and shopkeeper can be reached',()=>{
 const m=load(r);
 assert.ok(walkable(m,...m.spawn),'spawn');
 const islands=[];
 for(let y=0;y<m.rows;y++)for(let x=0;x<m.cols;x++)if(walkable(m,x,y)&&!route(m,m.spawn,[x,y]))islands.push(x+','+y);
 assert.deepEqual(islands,[],'tiles that look walkable but cannot be reached');
 for(const s of m.spots)assert.notEqual(route(m,m.spawn,s.at),null,'spot '+s.id);
 for(const w of m.water??[])if(w.near)assert.notEqual(route(m,m.spawn,w.near),null,'water '+w.id);
 const who=cast[r.slug];
 if(who)assert.ok([[0,1],[1,0],[0,-1],[-1,0]].some(([dx,dy])=>route(m,m.spawn,[who.at[0]+dx,who.at[1]+dy])),'beside '+who.id);
});
