import {test} from 'node:test';import assert from 'node:assert/strict';
import {outfitFor,drawCasual} from '../src/outfit.js';import {AREA_GROUPS} from '../src/area-picker.js';
test('all town, station, commercial floors and bus shortcuts switch to casual; bath maps retain bathing outfit',()=>{
 for(const g of AREA_GROUPS)for(const [id] of g.rooms)assert.equal(outfitFor(id),(g.id==='bathhouse'||g.id==='test')?'bathwear':'casual',id);
});
test('clay casual drawing uses the original body size/sole anchor and authored walk frame',()=>{
 let call;const ctx={save(){},restore(){},translate(){},scale(){},rotate(){},drawImage(...a){call=a;}};
 drawCasual(ctx,'atlas',{row:1},{x:50,y:75,size:122,face:'left'});
 assert.deepEqual(call,['atlas',160,220,160,220,-80,-213,160,220]);
});
