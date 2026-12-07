import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CENTER_CAMERA,centerHeroSize,createLabCamera} from '../src/lab-camera.js';
import {LAB_MODES,positionKey,sceneFor} from '../src/lab-modes.js';
import {outfitFor} from '../src/outfit.js';
import {projector,route,walkable} from '../src/space.js';

const W=1440,H=811,near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} ≠ ${b}`);
const m=JSON.parse(readFileSync(new URL('../public/map.json',import.meta.url)));
const p=projector(m.projection);
const world=([x,y])=>p.screen((x+.5)/m.cols,(y+.5)/m.rows).map((v,i)=>v*(i?H:W));

test('E compares against A at the same position and with the same costume',()=>{
 assert.equal(LAB_MODES['lab-center'].camera,'center');
 assert.equal(sceneFor('lab-center'),'bath');
 assert.equal(positionKey('lab-center'),positionKey('lab-oblique'));
 assert.notEqual(positionKey('lab-center'),positionKey('bath'));
 assert.equal(outfitFor('lab-center'),'bathwear');
});

test('every walkable position fills the frame while keeping the hero at a constant position and size',()=>{
 const c=createLabCamera(W,H);
 c.reset('center',...world(m.spawn));
 for(let row=0;row<m.rows;row++)for(let col=0;col<m.cols;col++){
  if(!walkable(m,col,row))continue;
  const [wx,wy]=world([col,row]);
  const {x,y,zoom}=c.update(wx,wy,16);
  near((wx-x)*zoom,W*CENTER_CAMERA.anchorX);
  near((wy-y)*zoom,H*CENTER_CAMERA.anchorY);
  near(centerHeroSize(zoom)*zoom,CENTER_CAMERA.heroHeight);
  assert.ok(x>=0&&y>=0&&x+W/zoom<=W&&y+H/zoom<=H,`empty frame edge at ${col},${row}`);
 }
});

test('center follows interpolated steps without lag and inverts taps at every step',()=>{
 const c=createLabCamera(W,H);
 const path=[m.spawn,...route(m,m.spawn,m.spots.find(s=>s.id==='window').at)];
 c.reset('center',...world(m.spawn));
 for(let i=1;i<path.length;i++)for(const q of [.25,.5,.75,1]){
  const a=world(path[i-1]),b=world(path[i]),[wx,wy]=a.map((v,j)=>v+(b[j]-v)*q);
  const {zoom,x,y}=c.update(wx,wy,16,{reduced:q===.5});
  const [ax,ay]=c.screenToWorld(W*CENTER_CAMERA.anchorX,H*CENTER_CAMERA.anchorY);
  near(ax,wx);near(ay,wy);assert.equal(c.moving,false);
  const hit=c.screenToWorld((b[0]-x)*zoom,(b[1]-y)*zoom);
  near(hit[0],b[0]);near(hit[1],b[1]);
 }
});
