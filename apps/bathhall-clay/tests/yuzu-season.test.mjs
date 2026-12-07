import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {afloat,YUZU_LIMITS,floatYuzu,yuzuEnabled,winterLine,paintYuzuSeason} from '../src/yuzu-season.js';
const m=JSON.parse(fs.readFileSync(new URL('../public/map.json',import.meta.url)));
function inside(x,y,poly){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
 const [a,b]=poly[i],[c,d]=poly[j];
 if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
}return hit;}
test('manual mode is shareable and regular cast lines can still be used',()=>{
 assert.equal(yuzuEnabled('?room=bath&season=yuzu&time=night'),true);
 assert.equal(yuzuEnabled('?season=winter'),false);
 assert.match(winterLine(true,'grocer'),/取り置き/);
 assert.match(winterLine(true,'senpai'),/三浦さん/);
 assert.equal(winterLine(false,'senpai'),'');
 assert.equal(winterLine(true,'rider'),'');
});
test('yuzu drift gently within the water; both pools keep static fruit when motion stops',()=>{
 for(const p of m.water){
  const n=YUZU_LIMITS[p.id],first=afloat(p.id,n,0,{motion:false});
  assert.deepEqual(first,afloat(p.id,n,40,{motion:false}));
  assert.notDeepEqual(afloat(p.id,n,0),afloat(p.id,n,8));
  for(let t=0;t<30;t+=.27)for(const f of afloat(p.id,n,t))assert.ok(inside(f.x,f.y,p.edge),p.id);
 }
});
test('placing fruit affects only the selected pool and caps its count',()=>{
 const s={};
 assert.equal(floatYuzu(s,'wash'),false);assert.equal(floatYuzu(s,'__proto__'),false);
 for(let i=0;i<3;i++)assert.equal(floatYuzu(s,'large'),true);
 assert.equal(floatYuzu(s,'large'),false);assert.equal(floatYuzu(s,'small'),true);
 assert.deepEqual(s,{large:3,small:1});
});
test('season paints the real sign text, market crate and bath fruit without leaking canvas state',()=>{
 for(const room of ['entry','market','bath','station']){
  let depth=0,draws=0;const words=[];
  const g=new Proxy({},{get(_ctx,k){return (...args)=>{
    if(k==='save')depth++;if(k==='restore')depth--;if(k==='fillText')words.push(args[0]);
    if(k==='fill')draws++;if(k==='createRadialGradient')return {addColorStop(){}};
   };}});
  paintYuzuSeason(g,room,m,1440,811,{motion:false,night:true});
  assert.equal(depth,0,room);if(room==='station')assert.equal(draws,0);else assert.ok(draws>0);
  if(room==='entry')assert.deepEqual(words,['今日は','柚子湯']);
 }
});
