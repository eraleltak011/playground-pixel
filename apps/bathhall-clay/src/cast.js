import {route,deltas} from './space.js';

// Their navigation footprint and writing are independent of the background plate.
export const cast={
 bath:{
  id:'kouhai',name:'後輩の男子',art:'./art/npc-kouhai.webp',at:[10,7],
  line:'タオル、ちゃんと畳めました！ ……あ、最後の一枚だけ、ちょっとななめかも。'
 },
 lounge:{
  id:'senpai',name:'先輩のお姉さん',art:'./art/npc-senpai.webp',at:[4,3],
  line:'湯上がりの牛乳、一本冷やしてあるよ。ほら、障子のそばがあったかいから、そこ座りな。'
 },
 entry:{
  id:'keeper',name:'番台のおじいさん',art:'./art/npc-keeper.webp',at:[8,2],
  line:'靴は揃えとけよ。……あとな、風鈴が鳴ったら、中庭にいい風が来た合図だ。'
 }
};
export function withCast(map,who){
 if(!who)return map;
 return {...map,blocked:[...map.blocked,{id:'cast-'+who.id,rect:[...who.at,1,1]}]};
}
export function beside(who,cell){
 return !!(who&&cell&&Math.abs(who.at[0]-cell[0])+Math.abs(who.at[1]-cell[1])===1);
}
export function findApproach(map,from,who){
 if(!who)return null;
 const candidates=[];
 for(const [dx,dy] of Object.values(deltas)){
  const p=[who.at[0]+dx,who.at[1]+dy],r=route(map,from,p);
  if(r!==null)candidates.push({p,n:r.length,side:dx!==0});
 }
 return candidates.sort((a,b)=>Number(b.side)-Number(a.side)||a.n-b.n)[0]?.p??null;
}
