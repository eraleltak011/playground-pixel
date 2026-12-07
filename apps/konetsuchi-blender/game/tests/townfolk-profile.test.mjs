import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {parts,travel} from '../src/townfolk.js';
import {drawTownfolk,folkView} from '../src/townfolk-art.js';

test('view routing uses actual profile assets and mirrors only left',()=>{
 const mock=new Proxy({},{get(_,name){return name;}});
 function draw(face,gait){
  const log=[];
  const g=new Proxy({},{get(_,name){return (...args)=>log.push([name,...args]);}});
  drawTownfolk(g,mock,{hair:'bob',face:'glasses',wear:'coat',skin:'warm'},{x:80,y:214,size:220,face,moving:true,gait});
  return {log,layers:log.filter(([op])=>op==='drawImage').map(([,key])=>key)};
 }
 const right=draw('right',1),left=draw('left',1);
 assert.equal(folkView('down'),'front');assert.equal(folkView('up'),'back');
 assert.equal(folkView('left'),'profile');assert.equal(folkView('right'),'profile');
 assert.ok(right.layers.includes('side-face-glasses'));assert.ok(!right.layers.includes('face-glasses'));
 assert.ok(right.layers.includes('side-far-coat')&&right.layers.includes('side-near-coat'));
 assert.ok(right.log.some(([op,x])=>op==='scale'&&x===1));
 assert.ok(left.log.some(([op,x])=>op==='scale'&&x===-1));
 assert.notDeepEqual(draw('right',1).log,draw('right',-1).log);
 assert.ok(draw('up',0).layers.includes('back-bob'));
});
test('all interchangeable parts have their own profile art',()=>{
 const keys={skin:['skin','hand','ear'],face:['face'],hair:['hair'],wear:['wear','sleeve','far','near']};
 for(const [kind,prefixes] of Object.entries(keys))for(const option of Object.keys(parts[kind]))for(const prefix of prefixes){
  const asset=`side-${prefix}-${option}.webp`;
  assert.ok(existsSync(new URL('../public/art/townfolk/'+asset,import.meta.url)),asset);
 }
});
test('spatial pacing accounts for step length, personality, and yields and clamps extremes',()=>{
 assert.equal(travel({distance:56,pace:224}).duration,250);
 assert.equal(travel({distance:80,pace:224}).duration,357);
 assert.ok(travel({distance:80,pace:267}).duration<travel({distance:80,pace:196}).duration);
 assert.ok(travel({distance:56,pace:224,yielding:true}).duration<travel({distance:56,pace:224}).duration);
 assert.equal(travel({distance:1}).duration,132);assert.equal(travel({distance:600}).duration,460);
 assert.ok(travel({distance:80}).phase>travel({distance:56}).phase);
});
