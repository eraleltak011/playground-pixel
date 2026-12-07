import {createGameState,LEGACY_HOME_KEY} from './engine/game-state.js';
// The old home save key. It is only read once, to fold it into the game save.
export const HOME_KEY=LEGACY_HOME_KEY;
export const POCKET_MONEY=500;
export const OUTERWEAR=Object.freeze({ochre:'山吹色の上着',teal:'青緑の上着'});
// Home actions on top of the shared game state (flags home.coat and
// home.pocket-money, and the wallet). Accepts the game state, or a Storage for
// tests and older callers.
export function createHomeLife(source){
 const state=source?.wallet&&source?.flags?source:createGameState({storage:source});
 const coat=()=>state.flags.get('home.coat')==='teal'?'teal':'ochre';
 const claimed=()=>state.flags.has('home.pocket-money');
 return {
  get coat(){return coat();},get yen(){return state.wallet.yen;},get claimed(){return claimed();},
  changeCoat(){
   const next=coat()==='teal'?'ochre':'teal';
   if(next==='teal')state.flags.set('home.coat','teal');else state.flags.clear('home.coat');
   return OUTERWEAR[next];
  },
  takePocketMoney(){
   if(claimed())return 0;
   state.batch(()=>{state.flags.set('home.pocket-money');state.wallet.earn(POCKET_MONEY,'home.pocket-money');});
   return POCKET_MONEY;
  }
 };
}
const effects=Object.freeze({wardrobe:'着替える',desk:'机の引き出しを開ける',bed:'ひと休みする'});
export function homeActionLabel(mapId,spot,life){
 if(mapId!=='home'||!spot||!Object.hasOwn(effects,spot.id))return null;
 return spot.id==='desk'&&life.claimed?'机を調べる':effects[spot.id];
}
export function useHomeSpot(mapId,spot,life,tone){
 if(!homeActionLabel(mapId,spot,life))return null;
 if(spot.id==='wardrobe')return {message:life.changeCoat()+'に着替えた。'};
 if(spot.id==='desk')return {message:life.takePocketMoney()?'机の引き出しに残していた500円を、財布に入れた。':'引き出しには、町を描きかけた地図と短い鉛筆。'};
 if(tone==='night')return {tone:'day',message:'朝。窓から畳に、細い光が差しこんできた。'};
 return {tone:'night',message:'少し横になるつもりが、起きたら窓の外はもう夜だった。'};
}
