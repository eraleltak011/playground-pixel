import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {DIALOGUE_CAST,portraitFor} from '../src/dialogue-art.js';

test('only the three story speakers use separate high resolution portraits',()=>{
 assert.deepEqual(DIALOGUE_CAST,['keeper','grocer','stationer']);
 assert.equal(portraitFor('senpai'),null);
 for(const id of DIALOGUE_CAST){
  for(const phase of [false,true]){
   const file=portraitFor(id,phase);
   assert.equal(existsSync(new URL('../public/'+file.slice(2),import.meta.url)),true);
   const data=readFileSync(new URL('../public/'+file.slice(2),import.meta.url));
   assert.equal(data.toString('ascii',8,12),'WEBP');
  }
 }
});
