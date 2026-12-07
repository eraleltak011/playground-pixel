import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighborhoodEvents,eventNear,playNeighborhoodEvent,neighborhoodEventMoving,paintNeighborhoodEvents} from '../src/neighborhood-events.js';
const hallway={id:'hallway',spots:[{id:'postcards',at:[3,5],fixture:[820,440]}]};
const river={id:'river',spots:[{id:'river-edge',at:[4,9],fixture:[620,290]}]};
test('events respect adjacent route cells and cycle seasonal cards',()=>{
 const state=createNeighborhoodEvents(), event=eventNear('hallway',[2,5],hallway);
 assert.equal(event.label,'季節の絵はがきをめくる');assert.equal(eventNear('hallway',[2,4],hallway),null);
 assert.match(playNeighborhoodEvent(state,event,100),/春の桜/);
 assert.match(playNeighborhoodEvent(state,event,200),/夏の青もみじ/);
 assert.match(playNeighborhoodEvent(state,event,300),/秋の紅葉/);
 assert.match(playNeighborhoodEvent(state,event,400),/冬の雪見/);
 assert.match(playNeighborhoodEvent(state,event,500),/春の桜/);
 assert.equal(state.river,null);
});
test('river observation can repeat without relaunching an active flight',()=>{
 const state=createNeighborhoodEvents(), event=eventNear('river',[4,9],river);
 assert.match(playNeighborhoodEvent(state,event,400),/飛び立ち/);
 assert.match(playNeighborhoodEvent(state,event,900),/見守って/);
 assert.equal(state.river.started,400);
 assert.equal(neighborhoodEventMoving(state,'river',1000),true);
 assert.equal(neighborhoodEventMoving(state,'river',4000),false);
 assert.match(playNeighborhoodEvent(state,event,5000),/飛び立ち/);
 assert.equal(state.river.index,1);
});
test('reduced motion holds the same scene at different timestamps',()=>{
 const state=createNeighborhoodEvents();
 playNeighborhoodEvent(state,eventNear('river',[4,9],river),400);
 const paint=(ms,reduced)=>{
  const calls=[];
  const g=new Proxy({}, {get:(_,key)=>(...args)=>calls.push([key,...args]),set:(_,key,val)=>{calls.push([key,val]);return true;}});
  paintNeighborhoodEvents(g,state,river,ms,{reduced});
  return calls;
 };
 assert.deepEqual(paint(420,true),paint(2800,true));
 assert.notDeepEqual(paint(420),paint(2800));
 assert.deepEqual(paint(4100),[]);
});
