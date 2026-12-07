import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {createLabCamera} from '../src/lab-camera.js';import {LAB_MODES,positionKey,sceneFor} from '../src/lab-modes.js';import {route,projector} from '../src/space.js';
const W=1440,H=811;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
test('fixed camera is exact identity',()=>{
 const c=createLabCamera(W,H);c.reset('fixed',1200,140);c.update(10,90,500);
 assert.deepEqual(c.current,{zoom:1,x:0,y:0});assert.deepEqual(c.screenToWorld(123,456),[123,456]);assert.ok(!c.moving);
});
test('follow has deadzone, eases, and reaches a settled state',()=>{
 const c=createLabCamera(W,H),first=c.reset('follow',720,405.5);
 near(c.screenToWorld(W/2,H/2)[0],720);near(c.screenToWorld(W/2,H/2)[1],405.5);
 c.update(750,425,16);assert.deepEqual(c.current,first);
 c.update(880,490,16);const eased=c.current;assert.ok(eased.x>first.x&&eased.y>first.y&&c.moving);
 for(let i=0;i<100;i++)c.update(880,490,16);
 const stop=c.current;assert.ok(!c.moving&&stop.x>eased.x&&stop.y>eased.y);
 c.update(880,490,16);assert.deepEqual(c.current,stop);
});
test('follow clamp covers all edges, with instant motion-reduced positioning',()=>{
 const c=createLabCamera(W,H);c.reset('follow',-100,-50);assert.deepEqual(c.screenToWorld(0,0),[0,0]);
 c.update(5000,5000,16);assert.ok(c.moving);
 c.update(5000,5000,16,{reduced:true});const [x,y]=c.screenToWorld(W,H);near(x,W);near(y,H);assert.ok(!c.moving);
 c.reset('follow',-500,9000);const [l,b]=c.screenToWorld(0,H);near(l,0);near(b,H);
 c.reset('follow',10000,-150);const [r,t]=c.screenToWorld(W,0);near(r,W);near(t,0);
});
test('pointer conversion inverts world transform during a tween',()=>{
 const c=createLabCamera(W,H);c.reset('follow',620,390);c.update(1020,650,16);
 const {zoom,x,y}=c.current;
 for(const [wx,wy] of [[615,430],[1012,680],[150,77]]){
  const [rx,ry]=c.screenToWorld((wx-x)*zoom,(wy-y)*zoom);near(rx,wx);near(ry,wy);
 }
});
test('both overhead comparisons use the same scene and player state, unlike the ordinary bath',()=>{
 assert.equal(sceneFor('lab-top'),sceneFor('lab-follow'));
 assert.equal(positionKey('lab-top'),positionKey('lab-follow'));
 assert.notEqual(positionKey('lab-oblique'),positionKey('bath'));
 assert.equal(LAB_MODES['lab-top'].camera,'fixed');
 assert.equal(LAB_MODES['lab-follow'].camera,'follow');
});
test('overhead route, projection, and both wet-edge approaches are navigable',()=>{
 const m=JSON.parse(readFileSync(new URL('../public/maps/bath-top.json',import.meta.url)));
 const p=projector(m.projection),world=([x,y])=>p.screen((x+.5)/m.cols,(y+.5)/m.rows);
 for(const s of [...m.spots,...m.water.map(x=>({at:x.near,id:x.id+'-edge'}))]){
  assert.notEqual(route(m,m.spawn,s.at),null,s.id);
  const f=p.floor(...world(s.at));near(f[0],(s.at[0]+.5)/m.cols);near(f[1],(s.at[1]+.5)/m.rows);
 }
 assert.ok(m.water.length>=2);
});
