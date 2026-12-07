import test from 'node:test';
import assert from 'node:assert/strict';
import {stageFrame,stageToWorld} from '../src/portrait-stage.js';
import {ROOM_ZOOM} from '../src/walk-camera.js';
const bounds={worldWidth:1440,worldHeight:811};
test('portrait stays in frame at every map zoom and keeps an undistorted touch-to-world transform',()=>{
 for(const zoom of Object.values(ROOM_ZOOM))
 for(const foot of [[0,0],[720,405],[1440,811]]){
  const frame=stageFrame({x:0,y:0,zoom},{...bounds,portrait:true,centered:true,foot});
  assert.ok(frame.height>frame.width);
  assert.equal(frame.zoom,zoom);
  assert.ok(frame.x>=0&&frame.y>=0);
  assert.ok(frame.x+frame.width/zoom<=1440+.001&&frame.y+frame.height/zoom<=811+.001);
  const tapped=stageToWorld(frame,(foot[0]-frame.x)*zoom,(foot[1]-frame.y)*zoom);
  assert.ok(tapped&&Math.abs(tapped[0]-foot[0])<1e-5&&Math.abs(tapped[1]-foot[1])<1e-5);
 }
});
test('overview preserves the full map and ignores blank padding; desktop keeps the original crop',()=>{
 const cam={x:0,y:0,zoom:1};
 const frame=stageFrame(cam,{...bounds,portrait:true});
 assert.ok(frame.top>200);
 assert.equal(stageToWorld(frame,300,30),null);
 assert.deepEqual(stageToWorld(frame,0,frame.top),[0,0]);
 const desktop=stageFrame({x:171,y:217,zoom:2.25},bounds);
 assert.deepEqual(stageToWorld(desktop,450,450),[371,417]);
});
