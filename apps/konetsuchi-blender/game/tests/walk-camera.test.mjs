import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AREA_GROUPS} from '../src/area-picker.js';
import {createLabCamera,centerHeroSize,CENTER_CAMERA} from '../src/lab-camera.js';
import {walkCameraFor,ROOM_ZOOM} from '../src/walk-camera.js';
import {projector,walkable} from '../src/space.js';
const W=1440,H=811,near=(a,b)=>Math.abs(a-b)<1e-7;
const rooms=AREA_GROUPS.filter(g=>g.id!=='test').flatMap(g=>g.rooms.map(([id])=>id));
test('all 22 regular maps have individually tuned E framing and overview',()=>{
 assert.deepEqual(Object.keys(ROOM_ZOOM).sort(),rooms.slice().sort());
 assert.equal(ROOM_ZOOM.bath,CENTER_CAMERA.zoom);
 assert.ok(ROOM_ZOOM.station>ROOM_ZOOM.bus&&ROOM_ZOOM.bath>ROOM_ZOOM.town);
 assert.deepEqual(walkCameraFor('bath',true),{mode:'fixed'});
});
for(const room of rooms)test(room+': no empty camera edges or avatar clipping at any walking position',()=>{
 const c=createLabCamera(W,H),f=walkCameraFor(room);
 const m=JSON.parse(readFileSync(new URL(room==='bath'?'../public/map.json':'../public/maps/'+room+'.json',import.meta.url)));
 const p=projector(m.projection),world=(i,j)=>p.screen((i+.5)/m.cols,(j+.5)/m.rows).map((v,k)=>v*(k?H:W));
 c.reset(f.mode,...world(...m.spawn),f);
 for(let j=0;j<m.rows;j++)for(let i=0;i<m.cols;i++){
  if(!walkable(m,i,j))continue;
  const [wx,wy]=world(i,j),{x,y,zoom}=c.update(wx,wy,16);
  const xx=(wx-x)*zoom, yy=(wy-y)*zoom;
  assert.ok(x>=0&&y>=0&&x+W/zoom<=W+1e-7&&y+H/zoom<=H+1e-7,room);
  assert.ok(xx>=56&&xx<=W-56&&yy>=214&&yy<=H-15,`${room} ${i},${j}: ${xx},${yy}`);
  assert.ok(near(centerHeroSize(zoom)*zoom,CENTER_CAMERA.heroHeight));
  assert.ok(c.screenToWorld(xx,yy).every((value,k)=>near(value,[wx,wy][k])));
  if(x>0&&x<W-W/zoom-1e-7)assert.ok(near(xx,W*CENTER_CAMERA.anchorX));
  if(y>0&&y<H-H/zoom-1e-7)assert.ok(near(yy,H*CENTER_CAMERA.anchorY));
 }
});
