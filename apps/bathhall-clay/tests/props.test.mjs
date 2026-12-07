import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {PROPS,createPropState,nearProp,propLabel,activateProp,propsAnimating,paintProps} from '../src/props.js';
import {cast,withCast} from '../src/cast.js';import {route} from '../src/space.js';
test('all six tactile objects are accessible in their own rooms',()=>{
 for(const [room,p] of Object.entries(PROPS)){
  const raw=JSON.parse(readFileSync(new URL('../public/maps/'+room+'.json',import.meta.url)));
  const m=withCast(raw,cast[room]), at=m.spots.find(s=>s.id===p.spot)?.at;
  assert.ok(at,p.id);if(p.at)assert.deepEqual(p.at,at);
  assert.notEqual(route(m,m.spawn,at),null,p.id);
  assert.equal(nearProp(room,at,m),p);assert.equal(nearProp(room,[at[0]+1,at[1]+1],m),null);
 }
 assert.equal(nearProp('bath',[3,5]),null);
});
test('basket tag persists across visits while timed effects expire',()=>{
 const s=createPropState(),p=PROPS.changing;
 assert.equal(activateProp(s,null,0),'');
 assert.match(activateProp(s,p,1000),/札をかけた/);
 assert.match(propLabel(s,p),/外す/);assert.equal(propsAnimating(s,'changing',1850),false);assert.equal(propsAnimating(s,'shop',1200),false);
 assert.match(activateProp(s,p,2000),/札を外した/);assert.match(propLabel(s,p),/かける/);
});
test('all tactile layers draw and balance context scopes in night and reduced modes',()=>{
 let calls=0,depth=0;
 const ctx=new Proxy({globalAlpha:1},{get(o,k){return k==='save'?()=>depth++:k==='restore'?()=>depth--:
   k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):o[k]??(()=>calls++);}});
 for(const [room,p] of Object.entries(PROPS)){
  const s=createPropState(),before=calls;activateProp(s,p,1000);
  paintProps(ctx,s,room,1440,811,1500,{night:true,plate:{}});
  paintProps(ctx,s,room,720,405.5,1500,{reduced:true});
  assert.ok(calls>before,p.id);assert.equal(depth,0);
  if(room!=='changing'){const last=calls;paintProps(ctx,s,room,1440,811,1000+p.duration);assert.equal(calls,last);}
 }
});
