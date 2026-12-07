import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectableAt,overheadAnchor,markerPosition} from '../src/examine-marker.js';
import {walkCameraFor} from '../src/walk-camera.js';
import {stageFrame} from '../src/portrait-stage.js';
import {centerHeroSize} from '../src/lab-camera.js';

const m=JSON.parse(readFileSync(new URL('../public/maps/home.json',import.meta.url)));
const mark=cell=>inspectableAt(m,cell,null)?.id;
test('signals start when the fixture is reachable, not at entry or on exit',()=>{
 assert.equal(mark([7,8]),undefined);
 assert.equal(mark([7,10]),undefined);
 assert.equal(mark([3,2]),'wardrobe');
 assert.equal(mark([3,3]),'wardrobe');
 assert.equal(mark([4,3]),'wardrobe','diagonal in clear floor');
 assert.equal(mark([3,4]),'wardrobe','two straight steps');
 assert.notEqual(mark([3,5]),'wardrobe','beyond the radius');
 assert.equal(inspectableAt(m,[3,2],'wardrobe'),null);
 assert.equal(mark([13,7]),'desk');
});
test('no signal crosses a solid footprint between standable cells',()=>{
 const map={cols:2,rows:1,blocked:[],spots:[{id:'book',at:[1,0],note:'text'}],projection:[[0,0],[1,0],[1,1],[0,1]],footprints:[{points:[[.49,0],[.51,0],[.51,1],[.49,1]]}]};
 assert.equal(inspectableAt(map,[0,0]),null);
 assert.equal(inspectableAt(map,[1,0]).id,'book');
});
test('the marker transforms with the camera and stays inside cropped portrait art',()=>{
 const frame=stageFrame({x:50,y:100,zoom:1.35},{worldWidth:1440,worldHeight:811,portrait:true,centered:true,foot:[720,570]});
 const worldAtCenter=[frame.x+450/frame.zoom,frame.y+540/frame.zoom];
 assert.deepEqual(markerPosition(frame,worldAtCenter),[50,50]);
 const [x,y]=markerPosition(frame,[99999,-9000]);
 assert.ok(x>90&&x<96&&y>=7&&y<=9);
 const classical=stageFrame({x:0,y:0,zoom:1},{worldWidth:1440,worldHeight:811});
 assert.deepEqual(markerPosition(classical,[720,405.5]),[50,50]);
});
test('home fixtures frame smaller without changing the protagonist height in both displays',()=>{
 const {zoom}=walkCameraFor('home');
 assert.equal(zoom,1.35);
 for(const portrait of [false,true]){
  const frame=stageFrame({x:0,y:0,zoom},{worldWidth:1440,worldHeight:811,portrait,centered:true,foot:[720,555]});
  assert.equal(frame.zoom,zoom);
  assert.equal(centerHeroSize(zoom)*frame.zoom,214);
 }
});

test('an intervening blocked tile and a closed diagonal corner suppress the hint',()=>{
 const m={cols:3,rows:3,projection:[[0,0],[1,0],[1,1],[0,1]],blocked:[{rect:[1,0,1,1]}],spots:[{id:'photo',at:[2,0],note:'text'}]};
 assert.equal(inspectableAt(m,[0,0]),null,'not across the middle blocked tile');
 assert.equal(inspectableAt(m,[1,1]),null,'not across the diagonal corner');
 assert.equal(inspectableAt(m,[2,2])?.id,'photo','the open side still works');
});
test('head anchor follows the protagonist instead of the inspected fixture',()=>{
 const a=overheadAnchor([700,600],{size:220,zoom:2});
 assert.deepEqual(a,[700,384]);
 const b=overheadAnchor([720,610],{size:110,zoom:4,lift:6});
 assert.deepEqual(b,[720,499]);
});
