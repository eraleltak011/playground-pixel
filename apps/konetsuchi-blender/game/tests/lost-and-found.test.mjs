import test from 'node:test';
import assert from 'node:assert/strict';
import {createLostStory,LOST_KEY} from '../src/lost-and-found.js';
const actor=(room,actor,answer)=>({room,actor,answer});
test('lost mitten adventure requires the real characters in order and one observed clue',()=>{
 const memory=new Map([['konetsuchi.errands.v1','keep']]);
 const storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
 let game=createLostStory(storage);
 assert.equal(game.advance(actor('station','stationer','yellow')).changed,false);
 assert.equal(game.advance(actor('entry','keeper')).changed,true);
 assert.equal(game.advance(actor('entry','keeper')).changed,false);
 game=createLostStory(storage);assert.equal(game.step,1);
 assert.equal(game.advance(actor('market','grocer')).changed,true);
 assert.equal(game.advance(actor('station','stationer','white')).changed,false);
 assert.equal(game.advance(actor('market','stationer','yellow')).changed,false);
 assert.equal(game.advance(actor('station','stationer','yellow')).done,true);
 assert.equal(memory.get(LOST_KEY),'3');assert.equal(memory.get('konetsuchi.errands.v1'),'keep');
 game.reset();assert.equal(game.beat.actor,'keeper');
});
test('restricted storage still allows one-session play; malformed progress starts fresh',()=>{
 assert.equal(createLostStory({getItem(){throw Error();}}).advance(actor('entry','keeper')).changed,true);
 assert.equal(createLostStory({getItem:()=>'-1'}).step,0);
});
