// Tactile layers keyed to actual objects painted on each clay plate.
export const PROPS={
 changing:{id:'basket-tag',room:'changing',spot:'baskets',at:[2,5],label:'籐かごに札をかける',duration:850,msg:'籐かごの縁に、小さな藍色の札をかけた。'},
 lounge:{id:'warm-tea',room:'lounge',spot:'tea',at:[2,2],label:'お茶をいれる',duration:6000,msg:'湯のみから、ふわっと湯気が立った。'},
 sauna:{id:'sandglass',room:'sauna',spot:'timer',at:[10,4],label:'砂時計を返す',duration:10000,msg:'砂時計を返した。細い砂の筋が落ちていく。'},
 shop:{id:'fridge',room:'shop',spot:'milk',at:[12,3],label:'冷蔵庫の灯りをつける',duration:5000,msg:'冷蔵庫の灯りがつき、牛乳瓶が白く光った。'},
 entry:{id:'bell',room:'entry',spot:'counter',label:'番台のベルを鳴らす',duration:980,msg:'チン。小さな真鍮のベルが鳴った。'},
 courtyard:{id:'chime',room:'courtyard',spot:'wind-chime',label:'風鈴を鳴らす',duration:2400,msg:'ちりん、と庭に音が落ちた。'}
};
export const createPropState=()=>new Map();
export function nearProp(room,cell,map){
 const p=PROPS[room], at=p?.at??map?.spots.find(s=>s.id===p?.spot)?.at;
 return p&&at&&cell&&Math.abs(at[0]-cell[0])+Math.abs(at[1]-cell[1])<=1?p:null;
}
export const propLabel=(state,p)=>p?.id==='basket-tag'&&state.get(p.id)?.on?'籐かごの札を外す':p?.label??'';
export function activateProp(state,p,ms){
 if(!p||PROPS[p.room]!==p||!Number.isFinite(ms))return '';
 const on=p.id==='basket-tag'?!state.get(p.id)?.on:true;
 state.set(p.id,{start:ms,on});
 return on?p.msg:'籐かごから札を外した。';
}
export function propsAnimating(state,room,ms){
 const p=PROPS[room],s=p&&state.get(p.id);
 return !!s&&ms>=s.start&&ms-s.start<p.duration;
}
const clamp=x=>Math.max(0,Math.min(1,x));
const fade=(a,b,x)=>clamp((x-a)/(b-a));const color=(rgb,a)=>'rgba('+rgb+','+clamp(a)+')';
function path(g,p){g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();}
function light(g,x,y,r,rgb,a,sy=1){
 g.save();g.translate(x,y);g.scale(1,sy);const f=g.createRadialGradient(0,0,0,0,0,r);f.addColorStop(0,color(rgb,a));f.addColorStop(1,color(rgb,0));g.fillStyle=f;g.fillRect(-r,-r,r*2,r*2);g.restore();
}
function tag(g,q,on,reduced,anchor){
 const f=clamp(q/.85);g.translate(...(anchor??[318,373]));if(!reduced)g.rotate(Math.sin(f*12)*(1-f)*.24);g.globalAlpha*=on?1:1-f;
 g.strokeStyle='#ece0bd';g.lineWidth=2.3;g.beginPath();g.moveTo(-4,-2);g.quadraticCurveTo(1,-9,3,-1);g.lineTo(0,7);g.stroke();
 path(g,[[-10,7],[8,6],[12,10],[11,31],[8,35],[-9,34],[-12,29],[-12,11]]);
 const t=g.createLinearGradient(-9,5,11,35);t.addColorStop(0,'#789da5');t.addColorStop(.34,'#466f8f');t.addColorStop(1,'#294258');
 g.fillStyle=t;g.shadowColor='#483128a6';g.shadowBlur=4;g.shadowOffsetY=2.4;g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
 g.fillStyle='#d8d2a0';g.beginPath();g.ellipse(0,10,2,2,0,0,Math.PI*2);g.fill();g.fillRect(-5,27,10,1);
}
function tea(g,q,night,reduced,anchor){
 const [teaX,teaY]=anchor??[466,279];
 const f=fade(0,.4,q)*(1-fade(4,6,q)),t=reduced?1.8:q,ink=night?'215,232,221':'255,250,225';
 for(let i=0;i<6;i++){const v=(t*.47+i*.179)%1,x=teaX+(i%3-1)*4+Math.sin(v*6+i)*7,y=teaY-57*v,a=Math.sin(v*Math.PI)*f;
  light(g,x,y,8+v*11,ink,a*.38,.66);g.strokeStyle=color(ink,a*.38);g.lineWidth=1.6+1.6*(1-v);g.beginPath();g.moveTo(x-3,y+7);g.bezierCurveTo(x-11,y+1,x+7,y-4,x+2,y-10);g.stroke();}
}
function sand(g,q,night,reduced){
 const p=clamp(q/10),f=fade(0,.32,q)*(1-fade(9.4,10,q)),x=1174;
 g.globalAlpha*=f;
 path(g,[[1160,175],[1187,175],[1187,188],[1180,200],[1176,208],[1186,222],[1187,240],[1160,240],[1161,223],[1170,208],[1166,199],[1160,187]]);
 g.clip();g.fillStyle='rgba(102,60,29,.69)';g.fillRect(1159,175,30,65);g.fillStyle=night?'#f2b16c':'#ffd48e';
 const w=12*(1-p);path(g,[[x-w,188],[x+w,188],[x,188+17*(1-p)]]);g.fill();
 path(g,[[x-8-4*p,239],[x,238-13*p],[x+8+4*p,239]]);g.fill();
 for(let i=0;i<6;i++)g.fillRect(x+Math.sin(i*2)*.7,207+(((reduced?.34:q*2.7)+i/6)%1)*29,1.5,2.3);
}
function fridge(g,q,night,reduced){
 const a=fade(0,.33,q)*(1-fade(4.1,5,q));g.save();path(g,[[1155,230],[1230,228],[1241,236],[1242,400],[1234,408],[1151,408],[1147,400],[1147,242]]);g.clip();
 const f=g.createLinearGradient(1151,240,1234,409);f.addColorStop(0,color('184,237,232',a*.68));f.addColorStop(.37,color('191,242,221',a*.31));f.addColorStop(1,color('99,173,164',a*.26));g.globalCompositeOperation='screen';g.fillStyle=f;g.fillRect(1146,227,100,183);
 for(const y of [242,288,342,402]){g.fillStyle=color('211,246,234',a*.6);g.fillRect(1155,y,78,1.5);}
 const x=reduced?1192:1155+clamp(q/.9)*58;g.strokeStyle=color('231,255,244',a*.36);g.lineWidth=3;g.beginPath();g.moveTo(x,240);g.lineTo(x-12,389);g.stroke();g.restore();
 light(g,1199,466,64,'161,231,210',a*(night?.35:.21),.24);
}
function ping(g,id,q,reduced,plate,bellAnchor){
 const bell=id==='bell',[x,y]=bell?bellAnchor??[1064,310]:[1270,176],life=clamp(q/(bell?.98:2.4));
 if(!bell&&plate&&!reduced&&life<.98){
  // Restore the brown support from a neighboring column, then swing only the blue paper.
  const dx=Math.sin(q*17)*9*(1-life)**2;
  g.drawImage(plate,1283,199,18,64,1261,199,18,64);
  g.save();g.translate(x,201);g.rotate(dx/34);
  g.drawImage(plate,1261,201,18,62,-9,0,18,62);g.restore();
 }
 light(g,x,y,bell?43:42,'255,222,156',(1-life)*.25,.8);
 g.strokeStyle=color('255,226,165',(1-life)*.64);g.lineWidth=2;
 const r=13+(reduced?.4:life)*(bell?35:50);
 for(const a of [0,Math.PI]){g.beginPath();g.arc(x,y,r,a-.43,a+.43);g.stroke();}
}
export function paintProps(g,state,room,W,H,ms,{night=false,reduced=false,plate=null,bellAnchor=null,tagAnchor=null,teaAnchor=null}={}){
 const p=PROPS[room],s=p&&state.get(p.id);if(!s)return;
 const t=Math.max(0,ms-s.start);
 if(!(p.id==='basket-tag'&&s.on)&&t>=p.duration)return;
 g.save();g.scale(W/1440,H/811);const q=t/1000;
 if(p.id==='basket-tag')tag(g,q,s.on,reduced,tagAnchor);
 else if(p.id==='warm-tea')tea(g,q,night,reduced,teaAnchor);
 else if(p.id==='sandglass')sand(g,q,night,reduced);
 else if(p.id==='fridge')fridge(g,q,night,reduced);
 else ping(g,p.id,q,reduced,plate,bellAnchor);
 g.restore();
}
let audio;
export function chimeProp(p){
 if(!p||!['bell','chime'].includes(p.id))return;
 try{
  const C=globalThis.AudioContext??globalThis.webkitAudioContext;if(!C)return;
  audio??=new C();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const now=audio.currentTime, bells=p.id==='bell'?[880,1391]:[987,1567,2093];
  for(const [i,hz] of bells.entries()){const s=audio.createOscillator(),g=audio.createGain(),t=now+i*.035;s.type='sine';s.frequency.value=hz;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.068/(i+1),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.8+i*.08);
   s.connect(g);g.connect(audio.destination);s.start(t);s.stop(t+1.08);}
 }catch{/* The visual feedback also works without audio. */}
}
