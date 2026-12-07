import {itemById} from './items.js';
// One save for the whole game: story flags, money and inventory.
// UI code reads it and calls the methods below; it never writes storage itself.
// See docs/engine-contract.md for the rules shared with the UI side.
export const SAVE_KEY='konetsuchi.save.v1';
export const SAVE_VERSION=1;
export const MAX_YEN=999999;
// Legacy per-feature saves folded into the first save.
export const LEGACY_HOME_KEY='konetsuchi.home.v1';
const LEGACY_POCKET_MONEY=500;
const FLAG_NAME=/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const blank=()=>({version:SAVE_VERSION,yen:0,items:{},flags:{}});
const okYen=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX_YEN;
const okAmount=n=>Number.isSafeInteger(n)&&n>0;
export function isFlagName(name){return typeof name==='string'&&name.length<=80&&FLAG_NAME.test(name);}
export function isFlagValue(v){
 return typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v))||(typeof v==='string'&&v.length<=200);
}
// Accepts anything (an old save, a pasted debug export) and keeps only what is valid.
export function cleanSave(raw){
 const out=blank();
 if(!raw||typeof raw!=='object')return out;
 if(okYen(raw.yen))out.yen=raw.yen;
 for(const [id,count] of Object.entries(raw.items??{})){
  const item=itemById(id);
  if(item&&Number.isSafeInteger(count)&&count>0)out.items[id]=Math.min(count,item.max);
 }
 for(const [name,value] of Object.entries(raw.flags??{}))if(isFlagName(name)&&isFlagValue(value))out.flags[name]=value;
 return out;
}
export function migrateLegacy(storage){
 const out=blank();
 let home=null;
 try{home=JSON.parse(storage?.getItem(LEGACY_HOME_KEY)??'null');}catch{}
 if(home&&typeof home==='object'){
  if(home.coat==='teal')out.flags['home.coat']='teal';
  if(home.claimed===true){
   out.flags['home.pocket-money']=true;
   out.yen=okYen(home.yen)?home.yen:LEGACY_POCKET_MONEY;
  }
 }
 return out;
}
export function createGameState({storage=null}={}){
 let data=null;
 try{const raw=storage?.getItem(SAVE_KEY);if(raw!=null)data=cleanSave(JSON.parse(raw));}catch{}
 data??=migrateLegacy(storage);
 const listeners=new Set();
 let depth=0,queued=[];
 const save=()=>{try{storage?.setItem(SAVE_KEY,JSON.stringify(data));}catch{}};
 const emit=changes=>{for(const change of changes)for(const fn of [...listeners]){try{fn(change,api);}catch(e){console.error(e);}}};
 const commit=change=>{if(depth){queued.push(change);return;}save();emit([change]);};
 const flags={
  get(name,fallback=undefined){return Object.hasOwn(data.flags,name)?data.flags[name]:fallback;},
  has(name){return Object.hasOwn(data.flags,name)&&data.flags[name]!==false;},
  set(name,value=true){
   if(!isFlagName(name))throw new TypeError('bad flag name: '+name);
   if(!isFlagValue(value))throw new TypeError('bad flag value for '+name);
   const previous=flags.get(name);
   if(previous===value)return false;
   data.flags[name]=value;commit({type:'flag',name,value,previous});return true;
  },
  clear(name){
   if(!Object.hasOwn(data.flags,name))return false;
   const previous=data.flags[name];delete data.flags[name];
   commit({type:'flag',name,value:undefined,previous});return true;
  },
  all(){return {...data.flags};}
 };
 const wallet={
  get yen(){return data.yen;},
  canAfford(n){return okAmount(n)&&data.yen>=n;},
  earn(n,reason=''){
   if(!okAmount(n))return false;
   const yen=Math.min(MAX_YEN,data.yen+n),delta=yen-data.yen;
   if(!delta)return false;
   data.yen=yen;commit({type:'wallet',yen,delta,reason});return true;
  },
  spend(n,reason=''){
   if(!wallet.canAfford(n))return false;
   data.yen-=n;commit({type:'wallet',yen:data.yen,delta:-n,reason});return true;
  },
  // Debug menu only: puts the wallet at an exact amount.
  set(n,reason='debug'){
   if(!okYen(n))return false;
   const delta=n-data.yen;if(!delta)return false;
   data.yen=n;commit({type:'wallet',yen:n,delta,reason});return true;
  }
 };
 const inventory={
  list(){return Object.entries(data.items).map(([id,count])=>({id,count,item:itemById(id)}));},
  count(id){return data.items[id]??0;},
  has(id,n=1){return !!itemById(id)&&okAmount(n)&&inventory.count(id)>=n;},
  room(id){const item=itemById(id);return item?item.max-inventory.count(id):0;},
  add(id,n=1){
   if(!itemById(id)||!okAmount(n)||inventory.room(id)<n)return false;
   data.items[id]=inventory.count(id)+n;commit({type:'inventory',id,count:data.items[id],delta:n});return true;
  },
  remove(id,n=1){
   if(!okAmount(n)||!inventory.has(id,n))return false;
   const count=inventory.count(id)-n;
   if(count)data.items[id]=count;else delete data.items[id];
   commit({type:'inventory',id,count,delta:-n});return true;
  }
 };
 // Runs several changes as one: saved once, listeners told afterwards, and
 // everything rolled back if fn throws or returns false.
 function batch(fn){
  const before=structuredClone(data),mark=queued.length;
  const undo=()=>{data=before;queued.length=mark;};
  depth++;
  let result;
  try{result=fn(api);}
  catch(e){depth--;undo();throw e;}
  depth--;
  if(result===false){undo();return false;}
  if(!depth&&queued.length){const changes=queued;queued=[];save();emit(changes);}
  return result??true;
 }
 // Buying from a shop: pay and receive in one step, or nothing happens.
 function purchase(id,{price=itemById(id)?.price,count=1}={}){
  const item=itemById(id);
  if(!item)return {ok:false,reason:'unknown'};
  if(item.price===null||!Number.isSafeInteger(price)||price<0)return {ok:false,reason:'not-for-sale'};
  if(!okAmount(count))return {ok:false,reason:'invalid-count'};
  if(inventory.room(id)<count)return {ok:false,reason:'full'};
  const total=price*count;
  if(total>data.yen)return {ok:false,reason:'yen'};
  batch(()=>{if(total&&!wallet.spend(total,'buy:'+id))return false;return inventory.add(id,count);});
  return {ok:true,spent:total};
 }
 const api={
  flags,wallet,inventory,batch,purchase,
  subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
  snapshot(){return structuredClone(data);},
  load(raw){data=cleanSave(raw);commit({type:'load'});},
  reset(){data=blank();commit({type:'reset'});}
 };
 return api;
}
