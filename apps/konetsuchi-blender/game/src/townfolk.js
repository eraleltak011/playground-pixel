import {deltas,route,walkable} from './space.js';

export const parts=Object.freeze({
 skin:{peach:'ピーチ',honey:'はちみつ',warm:'ブラウン',rose:'ローズ'},
 face:{gentle:'にっこり',keen:'きりっと',glasses:'丸めがね'},
 hair:{crop:'ショート',bob:'ボブ',curls:'くせ毛',silver:'白髪の七三'},
 wear:{coat:'コート',cardigan:'カーディガン',vest:'ベスト',workshirt:'作業シャツ'},
 gender:{woman:'女性',man:'男性',unspecified:'指定なし'}
});
export const defaultLook=Object.freeze({skin:'peach',face:'gentle',hair:'crop',wear:'coat',gender:'unspecified'});
export function appearance(recipe={}){
 return Object.fromEntries(Object.entries(parts).map(([key,values])=>[key,Object.hasOwn(values,recipe[key])?recipe[key]:defaultLook[key]]));
}
const citizen=(id,name,gender,skin,face,hair,wear,steps,night,line,nightLine)=>({
 id,name,look:appearance({gender,skin,face,hair,wear}),steps,night,line,nightLine
});
export const townfolk={
 town:[
  citizen('tama','買い物帰りのタマさん','woman','peach','glasses','bob','coat',[[15,4],[19,4],[16,6],[8,4]],[[15,4],[10,4],[7,4]],'牛乳とパンだけのつもりが、また買いすぎちゃった。','お風呂の帰り道、ここの灯りが一番ほっとするね。'),
  citizen('sei','湯上がりのセイさん','man','warm','gentle','crop','workshirt',[[9,5],[4,4],[10,3],[13,4]],[[9,5],[4,5],[5,4]],'湯上がりのラムネは、一本だけって決めてる。','月が出てるよ。田んぼの水にも、もうひとつ。')
 ],
 lanes:[
  citizen('mugi','花壇を見に来たムギさん','unspecified','rose','keen','curls','cardigan',[[19,3],[21,3],[16,4],[12,2]],[[19,3],[21,5],[17,5]],'ここのあじさい、去年はもっと青かった気がする。','暗くなると、花の色より葉っぱの形がよく見えるね。'),
  citizen('gen','町内会のゲンさん','man','honey','glasses','silver','vest',[[11,3],[6,2],[3,5],[9,5]],[[11,3],[15,3],[9,6]],'リユース店に古いラジオが入ったって聞いたんだ。','事務所の赤い電話、夜中にも鳴るって噂だよ。')
 ],
 market:[
  citizen('yori','パン売り場のヨリさん','woman','warm','gentle','curls','vest',[[9,3],[10,4],[6,6],[5,4]],[[9,3],[11,4],[12,6]],'袋を開けると、帰り道までパンの匂いがするよ。','残ってるパン、明日の朝ごはんにちょうどいいな。'),
  citizen('natsu','夕飯を買いに来たナツさん','unspecified','honey','keen','crop','cardigan',[[4,4],[3,5],[8,6],[11,5]],[[4,4],[7,5],[9,6]],'今日はカレー。じゃがいもは小さいほうが好き。','この時間のスーパー、ちょっと静かで好きなんだ。')
 ]
};
export const tileKey=([x,y])=>x+':'+y;
const same=(a,b)=>!!a&&!!b&&a[0]===b[0]&&a[1]===b[1];
export function makeCrowdMap(map){
 // Never wait or walk on an exit, even while a resident yields.
 const portals=map.spots.filter(s=>s.room||s.id==='bus-stop');
 return {...map,blocked:[...map.blocked,...portals.map(s=>({rect:[...s.at,1,1]}))]};
}
const paces=Object.freeze({tama:236,sei:214,mugi:249,gen:196,yori:234,natsu:267});
// Speed is distance per second in the normal view, not tiles per second.
// Bounded times keep tiny perspective steps or a sidestep from jittering.
export function travel({pace=231,distance=55,yielding=false}={}){
 const unit=Number.isFinite(distance)&&distance>0?distance:55;
 const duration=Math.round(Math.max(132,Math.min(460,unit*1000/pace*(yielding?.8:1))));
 return {duration,phase:unit/45*Math.PI};
}
export function createCrowd(map,room,{point=null}={}){
 const floor=makeCrowdMap(map);
 const people=(townfolk[room]??[]).filter(p=>walkable(floor,...p.steps[0])).map((bio,i)=>({
  bio,cell:bio.steps[0],facing:i%2?'right':'left',walk:null,gait:0,wait:500+i*680,
  index:0,tone:'day',blockedTime:0,gestureAt:-Infinity,pace:paces[bio.id]??231,stops:0
 }));
 return {people,map:floor,point};
}
const occupied=(crowd,self,avoid)=>[
 ...crowd.people.filter(p=>p!==self).flatMap(p=>p.walk?[p.cell,p.walk.to]:[p.cell]),...avoid.filter(Boolean)
];
function start(crowd,p,to,yielding=false){
 const [a,b]=p.cell,dx=to[0]-a,dy=to[1]-b;
 p.facing=dx<0?'left':dx>0?'right':dy<0?'up':'down';
 const aPt=crowd.point?.(p.cell),bPt=crowd.point?.(to);
 const distance=aPt&&bPt?Math.hypot(bPt[0]-aPt[0],bPt[1]-aPt[1]):undefined;
 p.walk={to,time:0,...travel({pace:p.pace,distance,yielding})};
}
export function tickCrowd(crowd,dt,{tone='day',avoid=[],paused=false,chatId,now=0}={}){
 if(!crowd?.people.length||paused||!(dt>0))return false;
 let redraw=false;
 for(const [i,p] of crowd.people.entries()){
  if(p.walk){
   const passed=Math.min(p.walk.duration-p.walk.time,dt);
   p.walk.time+=passed;p.gait=(p.gait+passed/p.walk.duration*p.walk.phase)%(Math.PI*2);redraw=true;
   if(p.walk.time<p.walk.duration)continue;
   p.cell=p.walk.to;p.walk=null;
  }
  if(p.bio.id===chatId)continue;
  if(tone!==p.tone){p.tone=tone;p.index=0;p.wait=Math.min(650,p.wait);}
  const stops=tone==='night'?p.bio.night:p.bio.steps;
  const blocked=occupied(crowd,p,avoid).filter(q=>!same(q,p.cell));
  const busy=new Set(blocked.map(tileKey));
  const map={...crowd.map,blocked:[...crowd.map.blocked,...blocked.map(q=>({rect:[...q,1,1]}))]};
  if(avoid.some(q=>same(q,p.cell))){
   const side=Object.values(deltas).map(([x,y])=>[p.cell[0]+x,p.cell[1]+y])
    .find(q=>!busy.has(tileKey(q))&&walkable(map,...q));
   if(side){start(crowd,p,side,true);redraw=true;continue;}
  }
  if(p.wait>0){p.wait=Math.max(0,p.wait-dt);continue;}
  const goal=stops[p.index];
  if(same(p.cell,goal)){
   p.index=(p.index+1)%stops.length;p.wait=1550+(p.stops++%3)*350+i*180;p.blockedTime=0;p.gestureAt=now+.14;
   continue;
  }
  const path=route(map,p.cell,goal);
  if(path?.length){p.blockedTime=0;start(crowd,p,path[0]);redraw=true;}
  else{
   p.wait=180+i*75;p.blockedTime+=p.wait;
   if(p.blockedTime>=1150){p.index=(p.index+1)%stops.length;p.blockedTime=0;}
  }
 }
 return redraw;
}
export function nearTownfolk(crowd,cell){
 if(!crowd||!cell)return null;
 return crowd.people.find(p=>!p.walk&&Math.abs(p.cell[0]-cell[0])+Math.abs(p.cell[1]-cell[1])===1)??null;
}
