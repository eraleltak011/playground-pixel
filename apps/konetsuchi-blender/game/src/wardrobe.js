// Changing into a bath towel in the 脱衣所. The choice holds while the hero stays in the bath
// rooms (脱衣所・大浴場・サウナ・露天風呂); stepping back into the hallway means dressing again.
export const TOWEL_ROOMS=new Set(['changing','bath','sauna','outdoor']);
const KEY='konetsuchi.bathOutfit';
let outfit=(()=>{try{return sessionStorage.getItem(KEY)==='towel'?'towel':'work';}catch{return 'work';}})();
const save=()=>{try{sessionStorage.setItem(KEY,outfit);}catch{}};
export const bathOutfit=()=>outfit;
// The outfit actually drawn in a room: 'towel' only inside the bath rooms.
export function wornIn(room,base){
 if(base==='casual')return 'casual';
 return outfit==='towel'&&TOWEL_ROOMS.has(room)?'towel':'work';
}
// Leaving the bath rooms puts the work clothes back on.
export function enterRoom(room){if(outfit==='towel'&&!TOWEL_ROOMS.has(room)){outfit='work';save();}}
export function wardrobeAt(room,cell,map){
 if(room!=='changing'||!cell)return null;
 const at=map?.spots?.find(s=>s.id==='baskets')?.at;
 return at&&Math.abs(at[0]-cell[0])+Math.abs(at[1]-cell[1])<=1?at:null;
}
export const wardrobeLabel=()=>outfit==='towel'?'仕事着に着替える':'タオルに着替える';
export function toggleWardrobe(){
 outfit=outfit==='towel'?'work':'towel';save();
 return outfit==='towel'?'籐かごに仕事着をたたんで、タオルを巻いた。':'タオルをかごに戻して、仕事着に袖を通した。';
}
export function setBathOutfit(next){outfit=next==='towel'?'towel':'work';save();}
