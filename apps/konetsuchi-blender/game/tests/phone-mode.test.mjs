import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initialPhoneMode,primaryPhoneAction,PHONE_PRIMARY_ACTIONS} from '../src/phone-mode.js';

test('portrait phone layout is the narrow default, with explicit mode override',()=>{
 assert.equal(initialPhoneMode(null,true),true);
 assert.equal(initialPhoneMode(null,false),false);
 assert.equal(initialPhoneMode('phone',false),true);
 assert.equal(initialPhoneMode('classic',true),false);
});
test('primary action follows available room buttons, choosing transit before overlap',()=>{
 const pick=(...ids)=>primaryPhoneAction((selector,id)=>ids.includes(id))?.[0];
 assert.equal(pick('water','facility','door','portal'),'portal');
 assert.equal(pick('ride','road','portal'),'ride');
 assert.equal(pick('townfolk','water'),'townfolk');
 assert.equal(pick('water'),'water');
 assert.equal(pick(),undefined);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const [,selector] of PHONE_PRIMARY_ACTIONS)assert.ok(html.includes('id="'+selector.slice(1).split(' ')[0]+'"'),selector);
 const dock=html.slice(html.indexOf('id="phone-pad"'),html.indexOf('id="bus-strip"'));
 assert.deepEqual(new Set([...dock.matchAll(/data-dir="(\w+)"/g)].map(m=>m[1])),new Set(['up','left','right','down']));
});
