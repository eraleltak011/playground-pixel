import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cubicAt,flowFor,coldCurve} from '../src/flow.js';
function inside(poly,x,y){
 let yes=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [xi,yi]=poly[i],[xj,yj]=poly[j];
  if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)yes=!yes;
 }
 return yes;
}
test('the hot spouts follow visible stone outlets and land inside existing water',()=>{
 for(const [slug,url] of [['bath','../public/maps/bath-walk.json'],['outdoor','../public/maps/outdoor.json']]){
  const map=JSON.parse(readFileSync(new URL(url,import.meta.url),'utf8')),f=flowFor(slug);
  const start=cubicAt(f.stream,0),end=cubicAt(f.stream,1),p=map.water.find(s=>s.id===f.pool);
  assert.ok(end[1]-start[1]>55);
  assert.ok(inside(p.edge,end[0]/1440,end[1]/811));
  assert.ok(f.dir[1]>0&&f.distance>100);
 }
 assert.equal(flowFor('lounge'),null);
});
test('the wash-tap trajectory reaches the wooden bucket below its spout',()=>{
 const a=cubicAt(coldCurve,0), b=cubicAt(coldCurve,1);
 assert.ok(b[1]>a[1]&&b[0]<a[0]);
 assert.ok(b[0]>1220&&b[0]<1280&&b[1]>574&&b[1]<610);
 assert.deepEqual(cubicAt(coldCurve,1),coldCurve.at(-1));
});
