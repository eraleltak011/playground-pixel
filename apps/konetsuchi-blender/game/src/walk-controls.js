// Keyboard keys and on-screen pad buttons share one model of "what is held".
// Each press has an id (a key code, or 'p'+pointerId for the pad) and a direction.
const KEYS={ArrowUp:'up',ArrowRight:'right',ArrowDown:'down',ArrowLeft:'left',w:'up',d:'right',s:'down',a:'left'};
export function keyDirection(key){return KEYS[key]??KEYS[String(key).toLowerCase()]??null;}
export function createWalkControls({moving=()=>false}={}){
 const held=new Map();let pending=null;
 return {
  // True when the walker should step right away; a press that lands mid-step
  // is kept and handed back by next() once the tile ends.
  press(id,dir){
   if(held.has(id))return false;
   held.set(id,dir);
   if(moving()){pending=dir;return false;}
   return true;
  },
  release(id){held.delete(id);},
  clear(){held.clear();pending=null;},
  get active(){return held.size>0||pending!==null;},
  // What to walk when a tile ends. A short press that was already released
  // wins over keys still held, so ↑-held plus a quick → turns right once.
  next(){
   const tap=pending;pending=null;
   const dirs=[...held.values()];
   if(tap&&!dirs.includes(tap))return {tap};
   if(dirs.length)return {held:dirs};
   return null;
  }
 };
}
