import test from 'node:test';
import assert from 'node:assert/strict';
import {createVisitorMotion,drawVisitorPose} from '../src/visitor-motion.js';
const drive=(m,ms,config={},dt=16)=>{for(let i=0;i<ms;i+=dt)m.update(Math.min(dt,ms-i),config);return m.pose();};

test('the original planted and left/right step rows advance without deforming legs, then settle',()=>{
 const m=createVisitorMotion(), seen=new Set();
 for(let i=0;i<32;i++){
  m.update(16,{moving:true});const p=m.pose();
  assert.equal(p.state,'walk');assert.equal(p.breathe,0);assert(p.lift>=0&&p.lift<=1.46);
  seen.add(p.row);
 }
 assert.deepEqual([...seen].sort(),[0,1,2]);
 const p=drive(m,40);assert.equal(p.state,'settle');assert.equal(p.row,0);assert(p.breathe<0);
 assert.equal(drive(m,210).state,'idle');
});

test('rest motion schedules a genuine two-arm stretch and a separate towel dab',()=>{
 const m=createVisitorMotion();
 assert.equal(drive(m,4500).state,'idle');
 let p=drive(m,690);
 assert.equal(p.state,'stretch');assert(p.left>1.5&&p.right< -1.5);
 assert.equal(p.row,0);
 p=drive(m,900);assert.equal(p.state,'idle');
 p=drive(m,7000);
 if(p.state!=='dab')p=drive(m,210);
 assert.equal(p.state,'dab');
 p=drive(m,410);
 assert(p.right < -2.2&&p.rag>.9);assert.equal(p.left,0);
});

test('explicit dry-and-hop/cheer work with idle animation disabled; pause does not start gestures',()=>{
 const m=createVisitorMotion(),opt={active:false};
 assert.equal(drive(m,25000,opt).state,'rest');
 assert.equal(m.trigger('unknown'),false);
 assert.equal(m.trigger('dab'),true);
 let p=drive(m,475,opt);
 assert.equal(p.state,'dab');assert(p.rag>.9&&p.right< -2.3);
 assert.equal(drive(m,500,opt).state,'rest');
 assert.equal(m.trigger('skip'),true);
 p=drive(m,270,{...opt,moving:true});assert.equal(p.state,'skip');assert(p.lift>8);
 p=drive(m,390,{...opt,moving:true});assert.equal(p.state,'walk');
 assert.equal(m.trigger('cheer'),false);
 drive(m,224,opt);assert.equal(m.trigger('cheer'),true);
 p=drive(m,329,opt);assert.equal(p.state,'cheer');assert(p.lift>3&&p.left>1.7);
 m.reset();assert.equal(m.animating,false);assert.equal(m.pose().lift,0);
});

test('reduced motion cancels transitions and keeps the frame at the original planted row',()=>{
 const m=createVisitorMotion();
 m.trigger('skip');const p=drive(m,250,{moving:true,reduced:true});
 assert.equal(p.state,'rest');assert.equal(p.row,0);assert.equal(p.lift,0);
 assert.equal(m.trigger('cheer'),false);assert.equal(drive(m,20000,{reduced:true}).state,'rest');
 drive(m,2,{reduced:false});assert.equal(m.trigger('cheer'),true);
});

test('renderer picks the correct facing, uses a feet anchor, adding cloth and clipped clay sleeves only for gesture',()=>{
 const events=[];let balance=0;
 const g=new Proxy({globalAlpha:1},{
  get(o,k){return o[k]??((...args)=>{events.push([k,...args]);if(k==='save')balance++;if(k==='restore')balance--;});},
  set(o,k,v){o[k]=v;return true;}
 });
 const m=createVisitorMotion(),atlas={width:480,height:660}, where={x:320,y:250,size:110,face:'left',night:true};
 drawVisitorPose(g,atlas,m.pose(),where);
 assert.deepEqual(events[1],['translate',320,250]);assert.deepEqual(events[2],['scale',-.5,.5]);
 assert.deepEqual(events[3],['translate',-80,-213]);
 assert(events.some(e=>e[0]==='drawImage'&&e[2]===160));
 assert.equal(balance,0);
 events.length=0;
 m.trigger('dab');const p=drive(m,475);
 drawVisitorPose(g,atlas,p,{...where,face:'down'});
 assert(events.some(e=>e[0]==='clip'&&e[1]==='evenodd'));
 assert(events.some(e=>e[0]==='drawImage'&&e[3]===18&&e[4]===38&&e[5]===24));
 assert.equal(balance,0);
});

test('wave has a changing arm angle, bow bends without moving the soles, then returns to rest',()=>{
 const m=createVisitorMotion(),paused={active:false};
 assert.equal(m.trigger('wave'),true);
 const a=drive(m,470,paused),b=drive(m,125,paused);
 assert.equal(a.state,'wave');assert(a.right<-1.8&&Math.abs(a.right-b.right)>.05);
 assert.equal(a.row,0);assert.equal(a.lift,0);
 drive(m,900,paused);assert.equal(m.pose().state,'rest');
 assert.equal(m.trigger('bow'),true);
 const bow=drive(m,430,paused);assert.equal(bow.state,'bow');assert.equal(bow.bow,1);assert(bow.breathe<-8);
 assert.equal(bow.lift,0);assert.equal(bow.row,0);
 assert.equal(drive(m,16,{moving:true}).state,'walk');
});
