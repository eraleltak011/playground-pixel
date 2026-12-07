import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {footprintAt,crossesFootprint} from '../src/object-footprints.js';
import {canTraverse,projector,route,walkable} from '../src/space.js';
import {cast,withCast} from '../src/cast.js';
const read=file=>JSON.parse(readFileSync(new URL('../public/maps/'+file+'.json',import.meta.url)));
test('straight lines cannot clip through the middle of a small obstruction even with safe landing cells',()=>{
 const map={cols:2,rows:1,projection:[[0,0],[1,0],[1,1],[0,1]],blocked:[],footprints:[
  {points:[[.48,.48],[.51,.48],[.51,.52],[.48,.52]],pad:.008}
 ]};
 assert.equal(walkable(map,0,0),true);
 assert.equal(walkable(map,1,0),true);
 assert.equal(canTraverse(map,[0,0],[1,0]),false);
 assert.equal(canTraverse(map,[1,0],[0,0]),false);
 assert.equal(route(map,[0,0],[1,0]),null);
 assert.equal(footprintAt(map,[.5,.472]),true);
 assert.equal(footprintAt(map,[.5,.472],{buffer:false}),false);
});
test('water and painted rims are guarded, and all authored paths still work',()=>{
 for(const [room,file] of [['bath','bath-walk'],['outdoor','outdoor']]){
  const m=withCast(read(file),cast[room]),p=projector(m.projection);
  const pos=([x,y])=>p.screen((x+.5)/m.cols,(y+.5)/m.rows);
  for(const w of m.water){
   assert.ok([w.center,...w.edge].every(point=>footprintAt(m,point)),room+' '+w.id);
   assert.ok(route(m,m.spawn,w.near),room+' water lookout');
  }
  for(const s of m.spots){
   const path=route(m,m.spawn,s.at);
   assert.notEqual(path,null,room+' '+s.id);
   let prev=m.spawn;
   for(const step of path){
    assert.equal(crossesFootprint(m,pos(prev),pos(step)),false);
    prev=step;
   }
  }
 }
 const outside=read('outdoor');
 for(const y of [6,7])assert.equal(canTraverse(outside,[2,y],[1,y]),false,'boulder row '+y);
 assert.ok(canTraverse(outside,[2,8],[1,8]),'the actual stone approach stays open');
});
