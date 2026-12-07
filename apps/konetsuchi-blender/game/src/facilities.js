const FIXTURES=Object.freeze({
 'mall-food':{spot:'samples',label:'手みやげ箱をのぞく',duration:1300,lines:['焼き菓子の箱を開けると、バターの匂い。小さな花の形だ。','桃色のリボン付き。誰への手みやげにしよう。']},
 'mall-style':{spot:'mirror',label:'鏡の前に立つ',duration:1000,lines:['鏡の前で、いつものタオルをちょっと直した。','上着を選んだら、銭湯帰りじゃないみたいに見えるかも。']},
 'mall-books':{spot:'book',label:'平積みの本をめくる',duration:1600,lines:['『町の音をあつめて』。開いたページに、風鈴のスケッチ。','しおりの裏に「読み終えたら、また湯屋で」。']},
 bus:{spot:'stop-button',label:'降車ボタンを押す',duration:1900,lines:['ピンポン。降車ボタンに橙色の灯りがついた。']},

 pachinko:{spot:'demo',label:'展示台のランプを見る',duration:2300,lines:['古い台のランプが、桃色、青、橙色の順に灯った。','音のしない展示台。最後に小さな星形のランプが灯った。']},
 reuse:{spot:'radio',label:'ラジオのつまみを回す',duration:1350,lines:['ザ、ザ……「川沿いは、そろそろ夕焼けです」。','ザ……「なくした片方の手袋、駅前の掲示板に届いています」。','小さなジングル。昔の放送が、まだ箱の中に残っているみたい。']},
 office:{spot:'phone',label:'受話器を取る',duration:1800,lines:['「忘れもの課です。忘れたものが何だったか、思い出したらお電話ください」。録音の声だ。','留守録が一周した。机のメモには「夜の三度目のベルは、出なくていい」。']},
 station:{spot:'departures',label:'発車案内を見る',duration:1800,lines:['発車案内を見た。帰りのバスは駅前口から。']}
});
export const stationBoard=Object.freeze([['1番線','川風町 行き','15:22'],['2番線','丘の上 行き','15:41'],['駅前バス','湯屋前 行き','16:10']]);
export const createFacilityState=()=>new Map();
export function facilityAt(map,cell){
 const f=FIXTURES[map?.id],place=f&&map.spots.find(x=>x.id===f.spot);
 return place&&cell&&Math.abs(place.at[0]-cell[0])+Math.abs(place.at[1]-cell[1])<=1?{...f,id:map.id,place}:null;
}
export function useFacility(state,action,ms){
 if(!action||!Number.isFinite(ms)||!Object.hasOwn(FIXTURES,action.id))return '';
 const f=FIXTURES[action.id],past=state.get(action.id);
 const count=past?past.count+1:0;
 state.set(action.id,{count,start:ms});
 return f.lines[count%f.lines.length];
}
export function facilityMoving(state,room,ms){
 const a=state.get(room);return !!a&&ms>=a.start&&ms-a.start<FIXTURES[room].duration;
}
export function paintFacility(g,state,map,ms,reduced=false,fixtureOverride=null){
 if(!facilityMoving(state,map.id,ms))return;
 const f=FIXTURES[map.id], s=state.get(map.id), loc=fixtureOverride??map.spots.find(x=>x.id===f.spot)?.fixture;
 if(!loc)return;
 const [x,y]=loc,q=(ms-s.start)/f.duration, a=Math.min(1,(1-q)*3);
 g.save();g.globalAlpha=a;
 const radius=map.id==='pachinko'?65:31, colors=['255,184,207','141,217,244','255,204,119'];
 const c=map.id==='pachinko'?colors[reduced?0:Math.min(2,Math.floor(q*3))]:map.id==='station'?'255,196,115':map.id==='office'?'246,146,111':'245,205,138';
 const glow=g.createRadialGradient(x,y,1,x,y,radius);
 glow.addColorStop(0,'rgba('+c+',.51)');glow.addColorStop(1,'rgba('+c+',0)');
 g.fillStyle=glow;g.fillRect(x-radius,y-radius,2*radius,2*radius);
 g.strokeStyle='rgba('+c+',.86)';g.lineWidth=2;
 const r=8+(reduced?.35:q)*27;
 g.beginPath();g.ellipse(x,y,r,r*.64,0,-.45,.45);g.stroke();g.beginPath();g.ellipse(x,y,r,r*.64,0,Math.PI-.45,Math.PI+.45);g.stroke();
 if(map.id==='pachinko'){
  for(const dx of [-19,0,19]){g.fillStyle='rgba('+c+',.8)';g.beginPath();g.arc(x+dx,y+5,3,0,Math.PI*2);g.fill();}
 }
 g.restore();
}
export const arrivals={hallway:{entry:'front',changing:'changing-door',bath:'bath-door',lounge:'lounge-door',shop:'shop-door',outdoor:'outdoor-door',sauna:'sauna-door',courtyard:'courtyard-door'},entry:{hallway:'noren'},changing:{hallway:'entry'},bath:{hallway:'entry'},lounge:{hallway:'entry'},shop:{hallway:'entry'},outdoor:{hallway:'entry'},sauna:{hallway:'entry'},courtyard:{hallway:'entry'},home:{lanes:'genkan'},river:{lanes:'river-entry'},town:{lanes:'lanes-door',market:'market-door',entry:'bath-door',station:'bus-stop',bus:'bus-stop'},lanes:{home:'from-home',town:'road-door',river:'river-path',pachinko:'pachinko-door',reuse:'reuse-door',office:'office-door'},station:{'mall-food':'mall-door',bus:'entry'},'mall-food':{station:'entry','mall-style':'stairs-up'},'mall-style':{'mall-food':'stairs-down','mall-books':'stairs-up'},'mall-books':{'mall-style':'stairs-down'}};
export const arrivingAt=(to,from)=>arrivals[to]?.[from]??null;
