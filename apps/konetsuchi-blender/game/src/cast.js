import {route,deltas} from './space.js';

// Their navigation footprint and writing are independent of the background plate.
export const cast={
 bath:{
  id:'kouhai',name:'後輩の男子',art:'./art/balanced/npc-kouhai.webp',at:[10,7],
  line:'タオル、ちゃんと畳めました！ ……あ、最後の一枚だけ、ちょっとななめかも。'
 },
 lounge:{
  id:'senpai',name:'先輩のお姉さん',art:'./art/balanced/npc-senpai.webp',at:[4,3],
  line:'湯上がりの牛乳、一本冷やしてあるよ。ほら、障子のそばがあったかいから、そこ座りな。'
 },
 entry:{
  id:'keeper',name:'番台のおじいさん',art:'./art/balanced/npc-keeper.webp',at:[8,2],
  line:'靴は揃えとけよ。……あとな、風鈴が鳴ったら、中庭にいい風が来た合図だ。'
 },
 ...Object.fromEntries([
  ['town','farmer','畑帰りの岡さん',[12,4],'このへんの風が変わると、田んぼの色も一度に変わるんだよ。','道が暗いから、白線のあるところを渡りな。湯屋の灯りはまだ見えるよ。'],
  ['lanes','driver','町内バスの高瀬さん',[14,1],'いまは休憩中。中心地行きは表の県道、田んぼの見える停留所からね。','この通り、店の灯りが消えると自転車の鈴がよく聞こえるんだ。'],
  ['market','grocer','レジの三浦さん',[13,4],'いらっしゃい。今日は焼きたての丸パンがよく売れるの。牛乳と一緒にどう？','閉店前に、明日のぶんのかごを揃えてるところ。お買い忘れはない？'],
  ['pachinko','curator','ランプ係の富田さん',[11,2],'ここは古いランプの展示室。丸い窓の下に立つと、違う色が一つずつ光るよ。','夜のほうが、古いランプのやさしい色がよく見える。'],
  ['reuse','thrift','リユース店の井上さん',[13,2],'あのラジオ、捨てられるところを引き取ったんだ。つまみを回して、音を拾ってみて。','そろそろ閉めるけど、ラジオはまだつけてていいよ。'],
  ['office','reception','忘れもの課の岸さん',[10,4],'こんにちは。落とし物ですか、思い出し物ですか？ どちらも赤い電話からどうぞ。','このビルで最後に消えるのは、いつも赤い電話の横の明かりです。'],
  ['shop','shopkeeper','売店のしずさん',[9,4],'湯上がりなら、いちばん冷えてる瓶は奥の段だよ。包み紙のものはお土産ね。','牛乳の瓶は置いていってね。明日の朝、まとめて洗うから。'],
  ['station','stationer','駅員の青木さん',[13,3],'駅ビルは右の通路から。改札を通らなくても、上の本屋さんまで行けます。','お帰りのバスなら駅前口です。発車案内も、念のため見てってね。'],
  ['mall-food','baker','焼き菓子屋の森さん',[4,5],'今日はバターの香りがいい日。左の試食台、ひとつつまんでいって。','焼き菓子はここで袋にまとめます。明日のぶんは、もうオーブンに入れました。'],
  ['mall-style','stylist','服屋のユウさん',[13,5],'その色、窓辺で見ると少し違って見えるよ。奥の鏡、自由に使ってね。','閉店の片付け前だから、鏡の前がいちばん空いてるよ。'],
  ['mall-books','bookseller','本と喫茶の栞さん',[16,4],'窓辺の席、いま空いてます。さっき開けた箱から、雨の日に読みたい本を出したところ。','次に読むところに栞を挟んでおくね。コーヒーのおかわりもどうぞ。'],
  ['hallway','mina','早番のミナさん',[11,2],'縁側は朝いちばんに拭くんです。絵はがき、どの季節から見る？','戸締まりの前に、庭をひと目だけ。夜の石灯籠も好きなんです。'],
  ['river','nobu','野鳥好きのノブさん',[13,2],'水辺をじっと見ていると、鳥のほうから姿を見せてくれるよ。','日が落ちたら、鳥の代わりに川の音を聞いて帰るのが楽しみでね。'],
  ['bus','rider','窓側の常連さん',[18,6],'このバス、田んぼの角だけゆっくり曲がるんです。窓から湯屋の煙突も見えるよ。','降りるときは、窓のそばのボタンを忘れずにね。']
 ].map(([room,id,name,at,line,nightLine])=>[room,{id,name,at,line,nightLine,art:'./art/balanced/npc-'+id+'.webp'}]))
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
export const castLine=(who,night=false)=>night&&who.nightLine?who.nightLine:who.line;
// Animate about the sole. There is no tile drift and reduced motion stops it.
export function castPose(who,t,{active=true,close=false,greeting=-Infinity}={}){
 if(!active)return {lean:0,breathe:1};
 const phase=(who.at[0]*.67+who.at[1]*.37)%6,age=t-greeting;
 const bow=age>=0&&age<.87?Math.sin(Math.PI*age/.87)**2:0;
 return {lean:Math.sin(t*1.21+phase)*.013+bow*.085,
  breathe:1+Math.sin(t*(close?2.35:1.74)+phase)*.006-bow*.06};
}
