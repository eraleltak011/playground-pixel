// Stage directions in the common 200px-tall sprite space. The sprite and
// gesture share the same scale and sole; props never affect the walking grid.
const rows=[
 ['keeper','小さくうなずく','none','nod', 0,-95,1.60,11.0],
 ['kouhai','タオルを広げて畳む','towel','fold', 17,-61,2.25,9.0],
 ['senpai','湯上がり牛乳を差し出す','milk','offer', 29,-66,1.95,10.0],
 ['farmer','手ぬぐいで額をぬぐう','towel','wipe', 31,-66,2.40,12.0],
 ['driver','時刻表を確認する','schedule','read', 23,-64,2.20,9.8],
 ['grocer','値札を貼り直す','tag','press', 27,-61,1.80,9.0],
 ['curator','小さなランプをかざす','lamp','lift', 26,-65,2.25,10.5],
 ['thrift','古いラジオの音を探す','radio','listen', 22,-61,2.40,11.5],
 ['reception','伝言メモを取る','memo','write', 20,-60,2.45,10.0],
 ['shopkeeper','牛乳瓶をくるっと見せる','milk','turn', 25,-65,2.05,9.4],
 ['stationer','発車案内と腕時計を見比べる','watch','watch', 19,-65,1.85,9.2],
 ['baker','パンの紙袋を整える','bag','fold', 18,-71,2.10,10.1],
 ['stylist','布を広げて色を確かめる','fabric','fan', 21,-67,2.35,10.2],
 ['bookseller','本のページをめくる','book','page', 18,-62,2.45,11.2],
 ['mina','絵はがきの角をそろえる','postcard','align', 21,-63,1.80,9.4],
 ['nobu','野鳥のスケッチを描く','fieldbook','sketch', 13,-67,2.55,12.4],
 ['rider','窓の外をちらっと眺める','none','glance', 0,-95,2.25,10.4],
 ['tama','買い物袋を持ち直す','bag','adjust', 28,-61,1.38,8.2],
 ['sei','ラムネをひと口飲む','ramune','sip', 25,-61,1.62,8.9],
 ['mugi','花のそばで少しかがむ','none','stoop', 0,-95,1.55,8.6],
 ['gen','町内会の回覧板を確かめる','clipboard','read', 18,-64,1.38,8.9],
 ['yori','パンの香りをかぐ','bag','sniff', 24,-63,1.40,8.8],
 ['natsu','買い物メモを指でたどる','memo','write', 21,-62,1.40,8.1]
];
export const gestures=Object.freeze(Object.fromEntries(rows.map(([id,label,prop,motion,x,y,duration,interval],i)=>[id,Object.freeze({label,prop,motion,x,y,duration,interval,offset:i*.713})])));
const limit=n=>Math.max(0,Math.min(1,n));
const ease=n=>{n=limit(n);return n*n*(3-2*n);};
const pulse=(p,a,b,c,d)=>ease((p-a)/(b-a))*(1-ease((p-c)/(d-c)));
export function residentGesture(id,t,{invoked=-Infinity,active=true,walking=false,onlyManual=false}={}){
 const spec=gestures[id];
 if(!spec||walking||!Number.isFinite(t))return null;
 const manualAge=t-invoked,manual=manualAge>=0&&manualAge<spec.duration;
 if(!active&&!manual)return null;
 if(onlyManual&&!manual)return null;
 const elapsed=manual?manualAge:(t+spec.offset+spec.interval*.71)%spec.interval;
 if(elapsed>spec.duration)return null;
 const p=active?elapsed/spec.duration:.58;
 const q=pulse(p,.02,.28,.70,.99), beat=Math.sin(p*Math.PI*5)*q;
 const swing={
  nod:[0,0,0,.035*q,1,-.004*q],fold:[-7*q,-6*q,.18*beat,.016*q,1+.25*q,0],
  offer:[11*q,-11*q,.09*q,-.017*q,1,0],wipe:[-20*q,-72*q,.33*q,.045*q,1,0],
  read:[-17*q,-18*q,-.15*q,.031*q,1,-.005*q],press:[6*q,-4*q+.9*beat,.10*beat,.026*q,1,0],
  lift:[-2*q,-32*q,-.18*q,.022*q,1,0],listen:[-4*q,-15*q,.11*beat,-.032*q,1,0],
  write:[-13*q,-11*q,.06*beat,.036*q,1,0],turn:[7*q,-15*q,beat*.18,.018*q,1-.21*q,0],
  watch:[-13*q,-24*q,-.26*q,.044*q,1,0],fan:[8*q,-14*q,beat*.19,-.017*q,1+.31*q,0],
  page:[-9*q,-8*q,.04*beat,.031*q,1,0],align:[-13*q,-5*q+.95*beat,-.11*q,.017*q,1,0],
  sketch:[-8*q,-13*q,.07*beat,.042*q,1,0],glance:[0,0,0,-.06*q,1,0],
  adjust:[9*q,-10*q,.15*beat,-.025*q,1,0],sip:[-22*q,-64*q,-.31*q,-.02*q,1,0],
  stoop:[0,0,0,.066*q,1,-.048*q],sniff:[-16*q,-53*q,-.13*q,.022*q,1,0],
 }[spec.motion];
 return {spec,p,alpha:ease(q*1.8),dx:swing[0],dy:swing[1],turn:swing[2],lean:swing[3],spread:swing[4],compress:swing[5]};
}
function rounded(g,x,y,w,h,r){
 g.beginPath();g.roundRect(x,y,w,h,r);
}
function clay(g,x,y,w,h,r,light,dark,stroke='#563b2c'){
 const c=g.createLinearGradient(x,y,x+w,y+h);
 c.addColorStop(0,light);c.addColorStop(.63,light);c.addColorStop(1,dark);
 g.fillStyle=c;g.strokeStyle=stroke;g.lineWidth=1.16;rounded(g,x,y,w,h,r);g.fill();g.stroke();
}
function ink(g,pts,color='#644a3b',w=1.3){
 g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.beginPath();
 pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
}
function spot(g,x,y,rx,ry,color){
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill();
}
function paintProp(g,prop,p,spread){
 if(prop==='towel'||prop==='fabric'){
  const half=(prop==='towel'?16:21)*spread,lift=Math.sin(p*7)*2;
  g.beginPath();g.moveTo(-half,-7);g.quadraticCurveTo(0,-14+lift,half,-7);
  g.lineTo(half-2,9);g.quadraticCurveTo(0,5+lift,-half-2,10);g.closePath();
  g.fillStyle=prop==='towel'?'#f1dfb7':'#b797ba';g.strokeStyle=prop==='towel'?'#9a805c':'#6e5577';g.lineWidth=1.15;g.fill();g.stroke();
  for(let i=-1;i<=1;i++)ink(g,[[i*8-3,-7],[i*8+1,5]],prop==='towel'?'#cabb98':'#dcc1d7',1);
  return;
 }
 if(prop==='milk'||prop==='ramune'){
  const soda=prop==='ramune';
  clay(g,-7,-14,14,26,4,soda?'#9ac1ab':'#fff2cf',soda?'#387466':'#c5a977');
  clay(g,-4,-20,8,8,2,soda?'#83b390':'#ead6ac','#806745');
  clay(g,-5,-21,10,4,2,soda?'#d9e4b0':'#dba783','#997251');
  ink(g,[[-4,-1],[4,-2]],soda?'#4a7d68':'#ac623d',2.4);
  return;
 }
 if(prop==='bag'){
  clay(g,-12,-10,24,22,4,'#e1bd85','#a16d41');
  ink(g,[[-6,-9],[-5,-17],[4,-17],[6,-10]],'#9f6e44',1.75);
  ink(g,[[-9,4],[8,4]],'#be9a68');return;
 }
 if(prop==='watch'){
  clay(g,-4,-13,8,23,3,'#947153','#5e4b45');
  clay(g,-7,-8,14,14,6,'#e3d4a6','#9d7954');
  ink(g,[[0,-5],[0,-1],[3,-1]],'#644a3b',1.05);return;
 }
 if(prop==='radio'){
  clay(g,-15,-9,30,18,3,'#aa7452','#69423a');
  clay(g,-12,-6,19,12,2,'#6d5d48','#3d3734');
  for(let y=-3;y<=3;y+=3)ink(g,[[-10,y],[3,y]],'#bba479',.8);
  spot(g,10,-3,2,2,'#eac49e');ink(g,[[11,-8],[15,-19]],'#876744');return;
 }
 if(prop==='lamp'){
  clay(g,-8,-8,16,18,4,'#755c44','#403e37');
  spot(g,0,0,6.5,6,'#ffd792');spot(g,0,-1,3,3,'#fff0b5');
  ink(g,[[-4,-9],[-4,-13],[3,-13],[4,-9]],'#5a4939',1.7);return;
 }
 if(prop==='fieldbook'){
  clay(g,-15,-10,30,20,3,'#f7e7bb','#bf9a71');
  ink(g,[[0,-8],[0,8]],'#ad835e');
  g.fillStyle='#887960';g.beginPath();g.moveTo(2,1);g.quadraticCurveTo(7,-5,10,-4);
  g.lineTo(13,-3);g.lineTo(9,-1);g.quadraticCurveTo(8,4,2,1);g.fill();
  ink(g,[[6,4],[4,7]],'#77745b',.9);
  ink(g,[[9+2*Math.sin(p*18),2],[16,-10]],'#815c3f',2.2);return;
 }
 const isBook=prop==='book',paper=prop==='tag'?'#ffd895':prop==='postcard'?'#e9dcca':'#f6e6c2';
 const width=prop==='tag'?15:isBook||prop==='schedule'?31:25;
 clay(g,-width/2,-10,width,20,3,paper,'#bda47d');
 if(isBook){
  ink(g,[[1,-8],[0,9]],'#9f7952');
  const q=Math.sin(p*Math.PI)**5;
  g.fillStyle='#fff1d0';g.beginPath();g.moveTo(0,8);g.quadraticCurveTo(5+11*q,-12,14,-7);g.lineTo(14,7);g.closePath();g.fill();
 }else if(prop==='postcard'){
  spot(g,-4,1,5.1,3.4,'#91a481');spot(g,4,-3,3,2.2,'#d99086');
 }else{
  if(prop==='clipboard')clay(g,-6,-12,12,4,1.8,'#a79066','#79644d');
  for(let y=-4;y<=5;y+=4)ink(g,[[-width*.30,y],[width*.25+(y%3),y]],'#967e59',1);
  if(prop==='memo')ink(g,[[width*.23,-2],[width*.55+2*Math.sin(p*14),-15]],'#a65647',2);
 }
}
export function paintGestureProp(g,pose,{scale=1,flip=1}={}){
 if(!pose||pose.spec.prop==='none'||pose.alpha<=.015)return;
 g.save();
 g.scale(scale*flip,scale);
 g.translate(pose.spec.x+pose.dx,pose.spec.y+pose.dy);
 g.rotate(pose.turn);g.globalAlpha*=pose.alpha;
 const prop=pose.spec.prop;
 const grip=['towel','fabric','book','radio','fieldbook','schedule'].includes(prop)?[-10,10]:[6];
 const pace=(1-Math.abs(pose.p-.5)*.4);
 for(const x of grip){
  const handNudge=(x<0?-1:1)*pose.spread;
  spot(g,x*pose.spread+handNudge,5,4.5*pace,5,'#9e664a');
  spot(g,x*pose.spread+handNudge,4,3.8,3.4,'#dca677');
 }
 paintProp(g,prop,pose.p,pose.spread);
 for(const x of grip)spot(g,x*pose.spread+(x<0?-1:1),6,2.1,2.4,'#d8a17b');
 g.restore();
}
