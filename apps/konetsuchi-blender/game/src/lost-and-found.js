export const LOST_KEY='konetsuchi.lost-mitten.v1';
export const beats=Object.freeze([
 {id:'take',actor:'keeper',room:'entry',name:'番台で忘れものを預かる',button:'青い手袋を預かる',hint:'銭湯内 → 玄関・番台。番台さんに声をかけよう。',line:'「休憩所に片方だけ落ちてた。親指だけ黄色い糸で繕ってある。県道の三浦さん、見覚えがあるかもしれん」'},
 {id:'trace',actor:'grocer',room:'market',name:'スーパーの三浦さんに聞く',button:'青い手袋について聞く',hint:'番台から県道へ出て、緑のひさしのミニスーパーへ。',line:'「黄色い糸なら、駅員の青木さんよ。さっき丸パンを買ったとき、片方だけ手袋してた。湯屋前のバスで中央駅に行けるよ」'},
 {id:'return',actor:'stationer',room:'station',name:'中央駅の青木さんに届ける',button:'手袋を届ける',hint:'県道の湯屋前バス停で時刻表を開いて乗車。車内の降り口から中央駅へ。',line:'「母が編んだ手袋です。親指だけ黄色で直してくれて……ああ、これで自転車に乗って帰れます。ありがとう」'}
]);
export function createLostStory(storage){
 let step=0;
 try{const saved=storage?.getItem(LOST_KEY);if(/^[0-3]$/.test(saved??''))step=Number(saved);}catch{}
 const save=()=>{try{storage?.setItem(LOST_KEY,String(step));}catch{}};
 return {
  get step(){return step;}, get beat(){return beats[step]??null;},
  advance({room,actor,answer}={}){
   const current=beats[step];
   if(!current||current.room!==room||current.actor!==actor)return {changed:false};
   if(current.id==='return'&&answer!=='yellow')return {changed:false,line:'「その色じゃないですね。親指、何色だったか覚えていますか？」'};
   step++;save();return {changed:true,line:current.line,done:step===beats.length};
  },
  reset(){step=0;save();}
 };
}
