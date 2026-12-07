import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {route} from '../src/space.js';import {createLabCamera} from '../src/lab-camera.js';import {PROFILES} from '../src/control-presets.js';
test('side view keeps one continuous walking row, visible water and reachable stations',()=>{
 const m=JSON.parse(readFileSync(new URL('../public/maps/bath-side.json',import.meta.url)));
 assert.equal(m.rows,1);const path=route(m,[0,0],[m.cols-1,0]);assert.equal(path.length,23);assert.ok(path.every(p=>p[1]===0));
 for(const s of m.spots)assert.notEqual(route(m,m.spawn,s.at),null,s.id);
 assert.equal(m.water.length,2);
});
test('horizontal camera looks ahead on either facing but keeps feet height stable',()=>{
 const c=createLabCamera(1440,811);c.reset('side',720,605);
 const r=c.update(720,605,16,{face:'right',reduced:true});
 const l=c.update(720,600,16,{face:'left',reduced:true});
 assert.equal(r.zoom,1.48);assert.ok(r.x>l.x);assert.equal(r.y,l.y);
 c.update(-30,605,16,{face:'left',reduced:true});assert.equal(c.current.x,0);
 c.update(2000,605,16,{face:'right',reduced:true});assert.ok(Math.abs(c.screenToWorld(1440,0)[0]-1440)<1e-7);
});
test('available UI modes are distinct, with no alternate movement algorithms attached',()=>{
 assert.deepEqual(PROFILES.map(p=>p.id),['tap','dpad','guide']);
 assert.equal(new Set(PROFILES.map(p=>p.hint)).size,3);
});
