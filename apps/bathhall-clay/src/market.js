// Make-believe basket: no prices, purchases, or persistence beyond this play session.
const goods=Object.freeze({produce:{id:'produce',label:'旬の野菜'},bread:{id:'bread',label:'丸パン'},milk:{id:'milk',label:'びんの牛乳'}});
export const createMarketState=()=>({picked:new Set(),wrapped:false});
export function marketBasket(state){
 const items=Object.values(goods).filter(x=>state.picked.has(x.id)),count=items.length,
 names=items.map(x=>x.label).join('・');
 return {items,count,wrapped:state.wrapped,label:state.wrapped?'紙袋：'+names:count?'かご：'+names:'かごは空っぽ'};
}
export function marketAction(map,cell,state){
 if(map?.id!=='market'||!cell)return null;
 const spots=map.spots.filter(p=>(p.id==='checkout'||Object.hasOwn(goods,p.id))&&Math.abs(p.at[0]-cell[0])+Math.abs(p.at[1]-cell[1])<=1);
 const here=spots.find(p=>p.at[0]===cell[0]&&p.at[1]===cell[1])??spots.find(p=>p.id==='checkout')??spots[0];
 if(!here)return null;
 if(here.id==='checkout')return state.wrapped?{kind:'reset',id:'checkout',label:'もう一度えらぶ',disabled:false}:{kind:'wrap',id:'checkout',label:'紙袋に包んでもらう',disabled:state.picked.size===0};
 if(state.wrapped)return null;
 const g=goods[here.id],picked=state.picked.has(g.id);
 return {kind:picked?'remove':'add',id:g.id,label:g.label+(picked?'をかごから戻す':'をかごに入れる'),disabled:false};
}
export function applyMarketAction(state,action){
 const no={changed:false,message:''};
 if(!action||action.disabled)return no;
 if(action.id==='checkout'){
  if(action.kind==='reset'&&state.wrapped){state.picked.clear();state.wrapped=false;return {changed:true,message:'かごを空にした。棚からまた好きなものをえらべる。'};}
  if(action.kind==='wrap'&&!state.wrapped&&state.picked.size){state.wrapped=true;return {changed:true,message:'選んだものを、かさっと紙袋に包んでもらった。'};}
  return no;
 }
 if(state.wrapped||!Object.hasOwn(goods,action.id))return no;
 const g=goods[action.id];
 if(action.kind==='add'&&!state.picked.has(g.id)){state.picked.add(g.id);return {changed:true,message:g.label+'を、かごにそっと入れた。'};}
 if(action.kind==='remove'&&state.picked.delete(g.id))return {changed:true,message:g.label+'を棚に戻した。'};
 return no;
}
