import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {route} from '../src/space.js';
import {createMarketState,marketAction,applyMarketAction,marketBasket} from '../src/market.js';
const load=id=>JSON.parse(readFileSync(new URL('../public/maps/'+id+'.json',import.meta.url)));
test('town connections reach the two doors, and both allow return to town',()=>{
 const town=load('town');for(const [spot,to] of [['bath-door','entry'],['market-door','market']]){
  const gate=town.spots.find(x=>x.id===spot);assert.equal(gate?.room,to);assert.notEqual(route(town,town.spawn,gate.at),null);
  const m=load(to),ret=m.spots.find(x=>x.room==='town');assert.ok(ret);assert.notEqual(route(m,m.spawn,ret.at),null);
 }
});
test('actual supermarket choices, empty checkout and repeatable paper bag',()=>{
 const m=load('market'),s=createMarketState(),x=id=>m.spots.find(p=>p.id===id).at,
   act=id=>marketAction(m,x(id),s);
 assert.equal(marketAction({...m,id:'shop'},x('produce'),s),null);
 assert.equal(act('checkout').disabled,true);assert.equal(applyMarketAction(s,act('checkout')).changed,false);
 for(const id of ['produce','bread','milk']){
   assert.notEqual(route(m,m.spawn,x(id)),null);
   const a=act(id);assert.equal(a.kind,'add');assert.equal(applyMarketAction(s,a).changed,true);assert.equal(applyMarketAction(s,a).changed,false);
 }
 assert.equal(marketBasket(s).count,3);assert.equal(act('bread').kind,'remove');applyMarketAction(s,act('bread'));
 assert.equal(marketBasket(s).count,2);assert.match(applyMarketAction(s,act('checkout')).message,/紙袋/);
 assert.equal(act('produce'),null);assert.ok(marketBasket(s).wrapped);
 assert.equal(act('checkout').label,'もう一度えらぶ');applyMarketAction(s,act('checkout'));
 assert.equal(marketBasket(s).count,0);assert.equal(act('milk').kind,'add');
});
