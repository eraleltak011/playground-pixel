import assert from 'node:assert/strict';
import test from 'node:test';
import {MAX_YEN,SAVE_KEY,LEGACY_HOME_KEY,cleanSave,createGameState} from '../src/engine/game-state.js';
import {ITEMS,itemById} from '../src/engine/items.js';
import {createHomeLife} from '../src/home-life.js';
const storage=(seed={})=>{const m=new Map(Object.entries(seed));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),raw:m};};
test('a new game starts empty and every change is saved',()=>{
 const db=storage(),s=createGameState({storage:db});
 assert.equal(s.wallet.yen,0);assert.deepEqual(s.inventory.list(),[]);assert.deepEqual(s.flags.all(),{});
 s.flags.set('story.intro');s.wallet.earn(300);s.inventory.add('milk',2);
 const again=createGameState({storage:db});
 assert.equal(again.flags.has('story.intro'),true);
 assert.equal(again.wallet.yen,300);
 assert.equal(again.inventory.count('milk'),2);
 assert.equal(JSON.parse(db.raw.get(SAVE_KEY)).version,1);
});
test('flags: names are dotted lower-case, values are bool/number/string',()=>{
 const s=createGameState();
 assert.equal(s.flags.set('lost-mitten.step',2),true);
 assert.equal(s.flags.set('lost-mitten.step',2),false,'same value is not a change');
 assert.equal(s.flags.get('lost-mitten.step'),2);
 assert.equal(s.flags.get('missing','none'),'none');
 s.flags.set('home.coat','teal');assert.equal(s.flags.has('home.coat'),true);
 s.flags.set('seen.keeper',false);assert.equal(s.flags.has('seen.keeper'),false,'false counts as not set');
 assert.equal(s.flags.clear('home.coat'),true);assert.equal(s.flags.clear('home.coat'),false);
 for(const bad of ['Story','a..b','.a','a b','','あ'])assert.throws(()=>s.flags.set(bad),TypeError,bad);
 assert.throws(()=>s.flags.set('ok',{}),TypeError);assert.throws(()=>s.flags.set('ok',NaN),TypeError);
});
test('wallet: never negative, capped, and only whole positive amounts',()=>{
 const s=createGameState();
 assert.equal(s.wallet.spend(1),false);
 assert.equal(s.wallet.earn(500),true);assert.equal(s.wallet.spend(120),true);assert.equal(s.wallet.yen,380);
 for(const bad of [0,-5,1.5,NaN,'10'])assert.equal(s.wallet.earn(bad),false,String(bad));
 assert.equal(s.wallet.canAfford(380),true);assert.equal(s.wallet.canAfford(381),false);
 s.wallet.earn(MAX_YEN*2);assert.equal(s.wallet.yen,MAX_YEN);
 assert.equal(s.wallet.set(42),true);assert.equal(s.wallet.yen,42);assert.equal(s.wallet.set(-1),false);
});
test('inventory: only catalog items, stack limits, removal',()=>{
 const s=createGameState();
 assert.equal(s.inventory.add('nope'),false);
 assert.equal(s.inventory.add('blue-mitten'),true);assert.equal(s.inventory.add('blue-mitten'),false,'key item max 1');
 assert.equal(s.inventory.add('bread',9),true);assert.equal(s.inventory.add('bread'),false,'max 9');
 assert.equal(s.inventory.room('bread'),0);
 assert.equal(s.inventory.remove('bread',10),false);assert.equal(s.inventory.remove('bread',9),true);
 assert.equal(s.inventory.has('bread'),false);
 assert.deepEqual(s.inventory.list().map(x=>[x.id,x.count,x.item.name]),[['blue-mitten',1,'青い片手袋']]);
});
test('purchase pays and receives together, or does nothing',()=>{
 const s=createGameState();
 assert.deepEqual(s.purchase('milk'),{ok:false,reason:'yen'});
 s.wallet.earn(200);
 const seen=[];s.subscribe(c=>seen.push(c.type));
 assert.deepEqual(s.purchase('milk'),{ok:true,spent:150});
 assert.deepEqual(seen,['wallet','inventory'],'listeners hear both, after the purchase');
 assert.equal(s.wallet.yen,50);assert.equal(s.inventory.count('milk'),1);
 assert.deepEqual(s.purchase('blue-mitten'),{ok:false,reason:'not-for-sale'});
 assert.deepEqual(s.purchase('ghost'),{ok:false,reason:'unknown'});
 s.wallet.earn(10000);s.inventory.add('milk',8);
 assert.deepEqual(s.purchase('milk'),{ok:false,reason:'full'});
 assert.equal(s.wallet.yen,10050);
});
test('batch rolls everything back on false or an error, and saves once',()=>{
 const db=storage(),s=createGameState({storage:db});let writes=0;const set=db.setItem;db.setItem=(k,v)=>{writes++;set(k,v);};
 s.batch(()=>{s.wallet.earn(10);s.flags.set('a');s.inventory.add('ramune');});
 assert.equal(writes,1);
 assert.equal(s.batch(()=>{s.wallet.earn(99);return false;}),false);assert.equal(s.wallet.yen,10);
 assert.throws(()=>s.batch(()=>{s.flags.set('b');throw new Error('x');}));assert.equal(s.flags.has('b'),false);
 s.batch(()=>{s.flags.set('outer');s.batch(()=>{s.flags.set('inner');return false;});});
 assert.equal(s.flags.has('outer'),true);assert.equal(s.flags.has('inner'),false,'inner batch undone alone');
});
test('subscribe tells what changed, and can be undone',()=>{
 const s=createGameState(),log=[];
 const off=s.subscribe(c=>log.push(c));
 s.flags.set('x',1);s.wallet.earn(5,'test');s.inventory.add('bread');
 assert.deepEqual(log,[{type:'flag',name:'x',value:1,previous:undefined},{type:'wallet',yen:5,delta:5,reason:'test'},{type:'inventory',id:'bread',count:1,delta:1}]);
 off();s.flags.set('y');assert.equal(log.length,3);
 s.subscribe(()=>{throw new Error('a broken listener does not stop the game');});
 assert.doesNotThrow(()=>s.flags.set('z'));
});
test('snapshot, load and reset (debug menu)',()=>{
 const s=createGameState();s.wallet.earn(70);s.flags.set('q','b');
 const snap=s.snapshot();snap.yen=0;assert.equal(s.wallet.yen,70,'snapshot is a copy');
 s.load({yen:1234,items:{milk:3,ghost:1,bread:99},flags:{'ok.flag':true,'Bad Flag':1}});
 assert.equal(s.wallet.yen,1234);assert.equal(s.inventory.count('milk'),3);
 assert.equal(s.inventory.count('bread'),9,'clamped to max');assert.equal(s.inventory.count('ghost'),0);
 assert.deepEqual(s.flags.all(),{'ok.flag':true});
 s.reset();assert.deepEqual(s.snapshot(),{version:1,yen:0,items:{},flags:{}});
 assert.deepEqual(cleanSave('junk'),{version:1,yen:0,items:{},flags:{}});
});
test('the old home save is folded into the first game save',()=>{
 const db=storage({[LEGACY_HOME_KEY]:JSON.stringify({coat:'teal',claimed:true,yen:320})});
 const s=createGameState({storage:db});
 assert.equal(s.wallet.yen,320);assert.equal(s.flags.get('home.coat'),'teal');assert.equal(s.flags.has('home.pocket-money'),true);
 const life=createHomeLife(s);assert.equal(life.coat,'teal');assert.equal(life.claimed,true);assert.equal(life.takePocketMoney(),0);
 const fresh=createGameState({storage:storage({[LEGACY_HOME_KEY]:JSON.stringify({claimed:true})})});
 assert.equal(fresh.wallet.yen,500,'claimed but no amount: the 500 yen from the desk');
});
test('home actions share the game state with everything else',()=>{
 const s=createGameState(),life=createHomeLife(s);
 assert.equal(life.takePocketMoney(),500);
 assert.equal(s.wallet.yen,500);
 assert.deepEqual(s.purchase('bread'),{ok:true,spent:120});
 assert.equal(life.yen,380);
});
test('the item catalog is well formed',()=>{
 for(const [id,item] of Object.entries(ITEMS)){
  assert.equal(item.id,id);assert.ok(item.name);assert.ok(['food','souvenir','key'].includes(item.kind),id);
  assert.ok(Number.isSafeInteger(item.max)&&item.max>0,id);
  assert.ok(item.price===null||Number.isSafeInteger(item.price)&&item.price>=0,id);
  if(item.kind==='key')assert.equal(item.price,null,id+': key items are not sold');
 }
 assert.equal(itemById('constructor'),null);
});

test('invalid purchase quantities and price overrides for key items cannot change state',()=>{
 const s=createGameState();s.wallet.earn(1000);const before=s.snapshot(),seen=[];s.subscribe(change=>seen.push(change));
 for(const count of [0,-1,1.5,NaN,Infinity,'2'])assert.deepEqual(s.purchase('bread',{count}),{ok:false,reason:'invalid-count'});
 assert.deepEqual(s.purchase('blue-mitten',{price:1}),{ok:false,reason:'not-for-sale'});
 assert.equal(s.inventory.has('bread',0),false);
 assert.deepEqual(s.snapshot(),before);assert.deepEqual(seen,[]);
});
test('load and reset inside a failed batch never persist or notify',()=>{
 const db=storage(),s=createGameState({storage:db});s.wallet.earn(400);const before=s.snapshot(),stored=db.raw.get(SAVE_KEY),seen=[];s.subscribe(c=>seen.push(c));
 assert.equal(s.batch(()=>{s.load({yen:25});s.reset();return false;}),false);
 assert.deepEqual(s.snapshot(),before);assert.equal(db.raw.get(SAVE_KEY),stored);assert.deepEqual(seen,[]);
 assert.throws(()=>s.batch(()=>{s.load({yen:50});throw Error('cancel');}));
 assert.deepEqual(s.snapshot(),before);assert.equal(db.raw.get(SAVE_KEY),stored);assert.deepEqual(seen,[]);
 s.batch(()=>{s.load({yen:300});s.wallet.earn(25);});
 assert.equal(s.wallet.yen,325);assert.equal(JSON.parse(db.raw.get(SAVE_KEY)).yen,325);assert.deepEqual(seen.map(c=>c.type),['load','wallet']);
});
