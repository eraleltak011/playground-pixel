/** Optional, local-only quests. No task progresses from a shortcut or a room visit alone. */
export const ERRANDS=Object.freeze([
 {id:'towels',title:'湯上がりの白いタオル',stamp:'湯気の印',mark:'steam',steps:[
  {room:'entry',actor:'keeper',place:'玄関・番台',hint:'番台のおじいさんに声をかける。',button:'タオルのおつかいを引き受ける',line:'休憩所に白いタオルを一枚、頼めるか。新しいのは売店のしずさんが出してくれる。'},
  {room:'shop',actor:'shopkeeper',place:'銭湯の売店',hint:'売店のしずさんに白いタオルを出してもらう。',button:'白いタオルを受け取る',line:'はい、洗いたて。まだ少しあったかいよ。休憩所のお姉さんに渡してね。'},
  {room:'lounge',actor:'senpai',place:'休憩所',hint:'休憩所のお姉さんに、白いタオルを渡す。',button:'白いタオルを届ける',line:'助かった。湯上がりの一番いいところを、ふかふかにしておけるね。手帳に湯気の印、押しとこうか。'}
 ]},
 {id:'umbrella',title:'バスに残った青い傘',stamp:'しずくの印',mark:'drop',steps:[
  {room:'office',actor:'reception',place:'古いビル・忘れもの課',hint:'忘れもの課の岸さんに声をかける。',button:'青い傘の捜しものを引き受ける',line:'青い傘のお問い合わせが来てます。町内バスで、窓側の常連さんに心当たりがないか聞いてみてもらえますか？'},
  {room:'bus',actor:'rider',place:'町内バス',hint:'町内バスの窓側の常連さんに、傘のことを聞く。',button:'青い傘のことを聞く',line:'あ、それなら窓の下。曲がり角で、座席の下まで転がっていったよ。'},
  {room:'bus',spot:'window',place:'町内バス・車窓前',hint:'「田んぼが見える窓」の見どころまで歩き、座席の下の青い傘を拾う。',button:'青い傘を拾う',line:'座席の下に、青い傘があった。忘れもの課へ持っていこう。'},
  {room:'office',actor:'reception',place:'古いビル・忘れもの課',hint:'忘れもの課の岸さんに青い傘を渡す。',button:'青い傘を届ける',line:'この持ち手、見覚えがあります。雨が止んだあとも迎えに来るそうですよ。ありがとう。'}
 ]},
 {id:'book',title:'夜勤明けに、ひと包み',stamp:'星の印',mark:'star',steps:[
  {room:'mall-food',actor:'baker',place:'駅ビル1F・食品',hint:'1Fの焼き菓子屋、森さんに声をかける。',button:'夜勤明けの届けものを引き受ける',line:'駅員の青木さんに焼き菓子を包んだの。3階の栞さんも預かりものがあるから、一緒に届けてくれる？'},
  {room:'mall-books',actor:'bookseller',place:'駅ビル3F・本とカフェ',hint:'3Fの栞さんから、預かりものを受け取る。',button:'預かっていた本を受け取る',line:'青木さんが何度も手に取っていた短編集。夜勤明けの朝にちょうどいい、一話ずつ短い本なんです。'},
  {room:'station',actor:'stationer',place:'こね土中央駅・改札',hint:'駅員の青木さんに、焼き菓子と本を渡す。',button:'焼き菓子と本を届ける',line:'二人とも覚えててくれたんだ。始発を送り出したら、窓のそばで一話だけ読もうかな。'}
 ]}
]);
export const ERRAND_KEY='konetsuchi-errands-v1';
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0;
export function createErrands(storage){
 let progress={};
 try{const data=JSON.parse(storage?.getItem(ERRAND_KEY)??'{}');if(data&&typeof data==='object')progress=data;}catch{}
 const done={};
 for(const q of ERRANDS)done[q.id]=valid(progress[q.id],q.steps.length);
 const list=()=>ERRANDS.map(q=>({...q,progress:done[q.id],complete:done[q.id]===q.steps.length,next:q.steps[done[q.id]]??null}));
 function nextAt({room,actor,spot}){
  for(const q of ERRANDS){
   const next=q.steps[done[q.id]];
   if(next&&next.room===room&&(next.actor?actor===next.actor:spot===next.spot))return {...q,next};
  }
  return null;
 }
 function advance(context){
  const q=nextAt(context);
  if(!q)return null;
  done[q.id]++;
  try{storage?.setItem(ERRAND_KEY,JSON.stringify(done));}catch{}
  return {title:q.title,line:q.next.line,stamp:done[q.id]===q.steps.length?q.stamp:null};
 }
 return {list,nextAt,advance};
}
