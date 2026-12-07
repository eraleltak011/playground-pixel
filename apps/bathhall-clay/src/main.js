import {createRoadside,roadsideAt,roadmapAction,roadsideMoving,busStops,paintVendor,paintRamune,paintBusSign} from './roadside.js';
import {createMarketState,marketAction,applyMarketAction,marketBasket} from './market.js';
import {createVisitorMotion,drawVisitorPose} from './visitor-motion.js';
import {PROPS,createPropState,nearProp,propLabel,activateProp,propsAnimating,paintProps,chimeProp} from './props.js';
import {cast,withCast,beside,findApproach} from './cast.js';
import {prepareLightPlate} from './light.js';
import {prepareGrove,paintGrove} from './grove.js';
import {prepareSurface,paintSurface} from './surface.js';
import {paintFlow} from './flow.js';
import {prepareAmbient,paintAmbient} from './ambient.js';
import {projector,deltas,walkable,route,nearWalkable} from './space.js';
const $=s=>document.querySelector(s),canvas=$('#view'),g=canvas.getContext('2d');
const status=$('#current'),note=$('#spot-note'),action=$('#interact'),live=$('#action-note');
const buttons=new Map(),held=new Map(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const W=1440,H=811;canvas.width=W;canvas.height=H;canvas.style.aspectRatio=W+'/'+H;
const same=(a,b)=>a?.[0]===b?.[0]&&a?.[1]===b?.[1], lerp=(a,b,q)=>a+(b-a)*q;
const keys={ArrowUp:'up',ArrowRight:'right',ArrowDown:'down',ArrowLeft:'left',w:'up',d:'right',s:'down',a:'left'};
const heroMotion=createVisitorMotion(),propState=createPropState(),propButton=$('#prop-toggle');
const roadState=createRoadside(),roadButton=$('#road-use'),timeTable=$('#bus-card'),busRows=$('#bus-rows');
const marketState=createMarketState(),basketPanel=$('#basket-panel'),basketText=$('#basket-text'),marketButton=$('#market-use'),doorButton=$('#door-use');
const gestureButtons=[...document.querySelectorAll('[data-gesture]')];
let propWasAnimating=false;
let m,P,room,visitor,cell,face='down',segment=null,queue=[],destination=null,spotTarget=null,walkTick=0,last=0,waterPulses=[];
const rooms={
 town:{label:'こね土町・県道沿い',map:'./maps/town.json',art:'./art/town.webp',note:'県道沿いに、古い銭湯と近所のスーパー。'},
 market:{label:'スーパー',map:'./maps/market.json',art:'./art/market.webp',note:'かごを手に、棚から好きなものをえらぶ。'},
 bath:{label:'大浴場',map:'./map.json',art:'./art/room.webp',note:'青釉の湯船と庭窓のある、最初の大浴場。'},
 changing:{label:'脱衣所',map:'./maps/changing.json',art:'./art/changing.webp',note:'籠と木の棚が並ぶ、湯屋の身支度の部屋。'},
 lounge:{label:'休憩所',map:'./maps/lounge.json',art:'./art/lounge.webp',note:'湯上がりに、畳と飲み物でひと休み。'},
 outdoor:{label:'露天風呂',map:'./maps/outdoor.json',art:'./art/outdoor.webp',note:'庭石と木漏れ日の、外の湯。'},
 sauna:{label:'サウナ',map:'./maps/sauna.json',art:'./art/sauna.webp',note:'木の段と丸いサウナストーンの部屋。'},
 shop:{label:'売店',map:'./maps/shop.json',art:'./art/shop.webp',note:'小さな菓子や牛乳瓶が並ぶ、湯屋の売店。'},
 entry:{label:'玄関・番台',map:'./maps/entry.json',art:'./art/entry.webp',note:'靴をそろえたら、のれんの向こうへ。'},
 courtyard:{label:'涼み中庭',map:'./maps/courtyard.json',art:'./art/courtyard.webp',note:'湯上がりの風と、小さな風鈴。'}
};
const roomButtons=[...document.querySelectorAll('.room-switch button')];
const cache=new Map(),positions=new Map(),renderCache=new Map();
const timeButtons=[...document.querySelectorAll('.time-switch button')];
let tone=new URL(location.href).searchParams.get('time')==='night'?'night':'day';
let rawRoom=null,surfaceLayer=null,groveLayer=null;
let actor=null,actorImage=null,talkTarget=null;
const chat=$('#cast-chat'),talkButton=$('#cast-talk');
function closeChat(){
 if(!chat.hidden){chat.hidden=true;delete document.body.dataset.speaker;}
}
function speak(who){
 if(!who||!actor||who.id!==actor.id)return;
 $('#cast-name').textContent=who.name;$('#cast-line').textContent=who.line;$('#cast-portrait').src=who.art;
 chat.hidden=false;document.body.dataset.speaker=who.id;
}
function talkTo(){
 if(loading||!actor||!actorImage)return;
 if(!segment&&beside(actor,cell)&&cell[0]!==actor.at[0]){speak(actor);return;}
 const target=findApproach(m,pathFrom(),actor);
 if(target)choose(target,null,actor);
}
talkButton.addEventListener('click',talkTo);
$('#cast-close').addEventListener('click',()=>closeChat());

function chooseLayers(){
 const key=activeRoom+':'+tone;
 if(!renderCache.has(key)){
  const plate=prepareLightPlate(rawRoom,activeRoom,tone,W,H);
  renderCache.set(key,{
   plate,
   ambient:prepareAmbient(plate,activeRoom,W,H),
   surface:prepareSurface(plate,m,W,H),
   grove:activeRoom==='outdoor'?prepareGrove(plate,W,H,rawRoom):null
  });
 }
 const layers=renderCache.get(key);
 room=layers.plate;ambientLayer=layers.ambient;surfaceLayer=layers.surface;groveLayer=layers.grove;
}
function setTone(input){
 const match=input==='night'?'night':'day';
 const changed=tone!==match;tone=match;
 for(const b of timeButtons)b.setAttribute('aria-pressed',String(b.dataset.time===tone));
 document.body.dataset.time=tone;
 if(changed&&rawRoom&&!loading){
  chooseLayers();needsPaint=true;
 }
 const url=new URL(location.href);
 if(tone==='night')url.searchParams.set('time','night');else url.searchParams.delete('time');
 history.replaceState(null,'',url);
}
const ambientButton=$('#ambient-toggle');
const preferenceKey='clay-bath-ambient-v1';
const tapButton=$('#tap-toggle');
let tapOn=true;
function nearTap(){
 if(activeRoom!=='bath'||loading||segment||!cell)return false;
 const wash=m.spots.find(x=>x.id==='wash');
 return wash&&Math.abs(wash.at[0]-cell[0])+Math.abs(wash.at[1]-cell[1])<=1;
}
tapButton.addEventListener('click',()=>{
 if(!nearTap())return;
 tapOn=!tapOn;needsPaint=true;
 tapButton.setAttribute('aria-pressed',String(tapOn));tapButton.textContent=tapOn?'蛇口をしめる':'蛇口をあける';
 document.body.dataset.tap=tapOn?'on':'off';
 live.textContent=tapOn?'洗い場の蛇口から水が流れます。':'洗い場の蛇口の水を止めました。';
});
document.body.dataset.tap='on';

let motionPreference;
try {motionPreference=localStorage.getItem(preferenceKey);} catch {}
let ambientMotion=motionPreference===null||motionPreference===undefined?!reduce.matches:motionPreference==='on';
let ambientClock=0,ambientEver=ambientMotion,ambientLayer=null,lastDraw=0,needsPaint=true;
function setAmbient(on,remember=false){
 ambientMotion=on;ambientEver||=on;needsPaint=true;
 ambientButton.setAttribute('aria-pressed',String(on));ambientButton.textContent='背景の動き：'+(on?'オン':'停止');
 document.body.dataset.ambient=on?'playing':'paused';
 if(remember){motionPreference=on?'on':'off';try{localStorage.setItem(preferenceKey,motionPreference);}catch{}}
}
setAmbient(ambientMotion);
ambientButton.addEventListener('click',()=>setAmbient(!ambientMotion,true));
reduce.addEventListener?.('change',e=>{if(motionPreference==null)setAmbient(!e.matches);});

let activeRoom=null,loading=false,requestId=0;
const requested=slug=>Object.hasOwn(rooms,slug)?slug:'town';
function getRoom(slug){
 if(!cache.has(slug)){
  const r=rooms[slug];
  cache.set(slug,Promise.all([fetch(r.map).then(res=>{if(!res.ok)throw Error('map '+res.status);return res.json()}),image(r.art),cast[slug]?image(cast[slug].art):Promise.resolve(null)]).catch(e=>{cache.delete(slug);throw e;}));
 }
 return cache.get(slug);
}
function image(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;});}
function xy([x,y]){const p=P.screen((x+.5)/m.cols,(y+.5)/m.rows);return [p[0]*W,p[1]*H];}
function pathFrom(){return segment?.to??cell;}
function waterAt(){
 if(segment||loading||!m)return null;
 return m.water.find(w=>Math.abs(w.near[0]-cell[0])+Math.abs(w.near[1]-cell[1])<=1);
}
function describe(spot){
 if(!spot)return;
 status.textContent=spot.label;note.textContent=spot.note;
 document.body.dataset.spot=spot.id;
 for(const [key,b] of buttons)if(key===spot.id)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');
}
function finished(){
 const reached=m.spots.find(s=>same(s.at,cell));
 if(spotTarget&&same(spotTarget.at,cell))describe(spotTarget);
 else if(reached)describe(reached);
 if(talkTarget&&beside(talkTarget,cell))speak(talkTarget);
 talkTarget=null;spotTarget=null;destination=null;document.body.dataset.moving='false';document.body.dataset.cell=cell.join(',');
 if(!reached){status.textContent=rooms[activeRoom].label;note.textContent=m.description??rooms[activeRoom].note;delete document.body.dataset.spot;for(const b of buttons.values())b.removeAttribute('aria-current');}
}
function choose(to,spot=null,speaker=null){
 if(loading||!m)return;
 const path=route(m,pathFrom(),to);
 if(path===null)return;
 closeBus();closeChat();held.clear();queue=path;destination=to;spotTarget=spot;talkTarget=speaker;
 if(!path.length&&!segment){finished();return;}
 document.body.dataset.moving='true';document.body.dataset.destination=to.join(',');
}
function start(next){
 if(!walkable(m,...next))return;
 const [x,y]=cell,[nx,ny]=next;
 face=Object.keys(deltas).find(k=>{const [dx,dy]=deltas[k];return nx===x+dx&&ny===y+dy;})??face;
 segment={from:cell,to:next,t:0};document.body.dataset.moving='true';
}
function step(dir){
 if(loading||!m)return;
 face=dir;needsPaint=true;talkTarget=null;closeChat();closeBus();
 const [dx,dy]=deltas[dir],[x,y]=cell;
 queue=[];spotTarget=null;destination=null;
 const next=[x+dx,y+dy];
 if(walkable(m,...next))start(next);
}
const motionNames={dab:'タオルで頬を拭いた。',cheer:'思わず両手をあげた。',skip:'ぽん、と小さく跳ねた。'};
function gesture(id){
 if(!m||loading||!heroMotion.trigger(id))return;
 needsPaint=true;live.textContent=motionNames[id];
}
const doorTitles={entry:'銭湯に入る',market:'スーパーに入る',town:'商店街へ出る',changing:'のれんをくぐる'};
function doorAt(){return !loading&&!segment&&cell&&m?.spots.find(s=>s.room&&same(s.at,cell)&&Object.hasOwn(rooms,s.room));}
function goDoor(){
 const spot=doorAt();if(!spot)return;
 const arrive=spot.room==='town'?activeRoom==='market'?'market-door':'bath-door':null;
 switchRoom(spot.room,{arrive,fresh:true});
}
function marketAt(){return !loading&&!segment&&m?marketAction(m,cell,marketState):null;}
function useMarket(){
 const result=applyMarketAction(marketState,marketAt());
 if(!result.changed)return;
 note.textContent=result.message;live.textContent=result.message;needsPaint=true;
 if(marketState.wrapped)heroMotion.trigger('cheer');
 refreshExtras();
}
function roadAt(){return !loading&&!segment&&roadsideAt(m,cell);}
function closeBus(){timeTable.hidden=true;roadState.timetable=false;}
function useRoad(){
 const p=roadAt(),text=roadmapAction(roadState,p,performance.now());
 if(!text)return;
 live.textContent=text;note.textContent=text;needsPaint=true;
 if(p.id==='bus-stop'){
  busRows.replaceChildren(...busStops.map(([route,...times])=>{
   const tr=document.createElement('tr'),th=document.createElement('th'),td=document.createElement('td');
   th.scope='row';th.textContent=route;td.textContent=times.join('　');tr.append(th,td);return tr;
  }));
  timeTable.hidden=false;$('#bus-close').focus({preventScroll:true});
 }else{heroMotion.trigger('cheer');document.body.dataset.road='vending';}
}
function refreshExtras(){
 const visible=activeRoom==='market',p=marketAt(),d=doorAt(),k=marketBasket(marketState),road=roadAt();
 roadButton.hidden=!road;if(road&&roadButton.textContent!==road.label)roadButton.textContent=road.label;
 basketPanel.hidden=!(visible||(k.wrapped&&['town','entry'].includes(activeRoom)));marketButton.hidden=!p;marketButton.disabled=!p||p.disabled;
 if(basketText.textContent!==k.label)basketText.textContent=k.label;
 if(p&&marketButton.textContent!==p.label)marketButton.textContent=p.label;
 if(basketPanel.dataset.count!==String(k.count))basketPanel.dataset.count=String(k.count);
 basketPanel.dataset.wrapped=String(k.wrapped);
 doorButton.hidden=!d;
 if(d&&doorButton.textContent!==doorTitles[d.room])doorButton.textContent=doorTitles[d.room]??rooms[d.room].label+'へ';
}
function propAt(){return !loading&&!segment&&nearProp(activeRoom,cell,m);}
function useProp(){
 const p=propAt();if(!p)return;
 const text=activateProp(propState,p,performance.now());
 if(!text)return;
 chimeProp(p);
 live.textContent=text;note.textContent=text;
 document.body.dataset.prop=p.id;needsPaint=true;
}
function refreshProps(){
 const p=propAt(),candidate=PROPS[activeRoom];
 propButton.hidden=!candidate;propButton.disabled=!p;
 const name=propLabel(propState,p??candidate);
 if(propButton.textContent!==name)propButton.textContent=name;
 for(const b of gestureButtons)b.disabled=reduce.matches||(!!segment&&b.dataset.gesture!=='skip');
}

function touchWater(){
 const w=waterAt();if(!w)return;
 waterPulses.push({id:w.id,at:performance.now()});heroMotion.trigger('cheer');
 document.body.dataset.touched=w.id;
 live.textContent='水面に小さな輪が広がりました。';
 note.textContent='湯面に、輪がひとつ、ふたつ。';
}
function clean(){held.clear();}
function mountSpots(){
 buttons.clear();$('#spots').replaceChildren();
 for(const spot of m.spots){
  const b=document.createElement('button');b.type='button';b.dataset.spot=spot.id;b.textContent=spot.label;
  b.addEventListener('click',()=>choose(spot.at,spot));$('#spots').append(b);buttons.set(spot.id,b);
 }
}
function bind(){
 for(const b of roomButtons)b.addEventListener('click',()=>switchRoom(b.dataset.room));
 for(const b of timeButtons)b.addEventListener('click',()=>setTone(b.dataset.time));
 action.addEventListener('click',touchWater);
 propButton.addEventListener('click',useProp);
 doorButton.addEventListener('click',goDoor);marketButton.addEventListener('click',useMarket);roadButton.addEventListener('click',useRoad);
 $('#bus-close').addEventListener('click',()=>{closeBus();if(!roadButton.hidden)roadButton.focus({preventScroll:true});});
 for(const b of gestureButtons)b.addEventListener('click',()=>gesture(b.dataset.gesture));
 window.addEventListener('keydown',e=>{
  if(loading||!m||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLButtonElement&&e.key===' ')return;
  const k=e.key,dir=keys[k]??keys[k.toLowerCase()];
  if(k==='Escape'&&!timeTable.hidden){closeBus();return;}
  if(k.toLowerCase()==='e'&&!e.repeat){if(doorAt())goDoor();else if(roadAt())useRoad();else if(marketAt())useMarket();else if(propAt())useProp();else touchWater();return;}
  if(!dir)return;e.preventDefault();
  if(!held.has(e.code)){held.set(e.code,dir);if(!segment)step(dir);}
 });
 window.addEventListener('keyup',e=>held.delete(e.code));
 window.addEventListener('blur',clean);
 for(const b of document.querySelectorAll('[data-dir]')){
  const dir=b.dataset.dir;
  b.addEventListener('pointerdown',e=>{if(e.button>0||loading||!m)return;e.preventDefault();b.setPointerCapture(e.pointerId);held.set('p'+e.pointerId,dir);if(!segment)step(dir);});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>held.delete('p'+e.pointerId));
  b.addEventListener('click',e=>{if(e.detail===0&&!segment)step(dir);});
 }
 let down=null;
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
 canvas.addEventListener('pointercancel',()=>{down=null;});
 canvas.addEventListener('pointerup',e=>{
  if(loading||!P){down=null;return;}
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>11){down=null;return;}down=null;
  const box=canvas.getBoundingClientRect();
  const px=(e.clientX-box.left)*W/box.width,py=(e.clientY-box.top)*H/box.height;
  if(actor&&actorImage){
   const [ax,ay]=xy(actor.at),[aw,ah]=npcSize(actor);
   if(Math.abs(px-ax)<aw*.43&&py>ay-ah*.89&&py<ay+4){talkTo();return;}
  }
  const gate=m.spots.find(s=>s.room&&s.hit&&px/W>=s.hit[0]&&py/H>=s.hit[1]&&px/W<=s.hit[2]&&py/H<=s.hit[3]);
  if(gate){if(doorAt()===gate)goDoor();else choose(gate.at,gate);return;}
  const [u,v]=P.floor(px/W,py/H);
  if(u<-.025||u>1.025||v<-.03||v>1.04)return;
  const to=nearWalkable(m,pathFrom(),u*m.cols,v*m.rows);
  if(to)choose(to,m.spots.find(s=>same(s.at,to))??null);
 });
}
function ellipse(x,y,rx,ry){
 g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);
}
function polygon(points){
 g.beginPath();for(let i=0;i<points.length;i++)g[i?'lineTo':'moveTo'](points[i][0]*W,points[i][1]*H);g.closePath();
}
function waterFX(ms){
 waterPulses=waterPulses.filter(a=>ms-a.at<1350);
 const t=ambientClock/1000;
 for(const w of m.water){
  g.save();polygon(w.edge);g.clip();
  const main=w.id==='large'||activeRoom==='outdoor',cx=w.center[0]*W,cy=w.center[1]*H;
  const xs=w.edge.map(p=>p[0]),ys=w.edge.map(p=>p[1]);
  const span=activeRoom==='bath'?(main?330:137):Math.max(100,(Math.max(...xs)-Math.min(...xs))*W*.68);
  const depth=activeRoom==='bath'?(main?124:35):Math.max(35,(Math.max(...ys)-Math.min(...ys))*H*.72);
  for(let i=0;i<(main?32:14);i++){
   const x=cx-span*.44+(i*73)%span+Math.sin(t*1.36+i)*7,y=cy-depth*.39+(i*31)%depth;
   const alpha=.075+.145*(1+Math.sin(t*2.17+i*.86))/2;
   g.strokeStyle='rgba(255,242,201,'+alpha+')';g.lineWidth=1.25+(i%3)*.35;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+9,y-3,x+13+(i%7),y-.1);g.stroke();
  }
  for(let j=0;j<3;j++){
   const age=(t*.42+j/3)%1;
   g.strokeStyle='rgba(255,244,211,'+((1-age)*.23)+')';g.lineWidth=1.5;
   ellipse(cx,cy,8+age*(main?59:36),3+age*(main?21:13));g.stroke();
  }
  for(const item of waterPulses.filter(x=>x.id===w.id)){
   const q=reduce.matches?.45:(ms-item.at)/1350;
   g.strokeStyle='rgba(255,247,219,'+((1-q)*.83)+')';g.lineWidth=2.8-q*1.7;
   ellipse(cx+34,cy+5,8+(main?85:63)*q,4+21*q);g.stroke();
   g.strokeStyle='rgba(247,243,212,'+((1-q)*.54)+')';g.lineWidth=1.25;
   ellipse(cx+34,cy+5,3+(main?69:49)*q,3+16*q);g.stroke();
  }
  g.restore();
  if(ambientEver)for(let i=0;i<4;i++){
   const q=(t*.19+i*.25)%1,x=cx+(i-1.2)*29+Math.sin(q*5+i)*13,y=cy-15-q*58;
   const glow=g.createRadialGradient(x,y,1,x,y,13+q*19);
   glow.addColorStop(0,'rgba(249,240,214,'+(Math.sin(Math.PI*q)*.084)+')');glow.addColorStop(1,'rgba(249,240,214,0)');
   g.fillStyle=glow;ellipse(x,y,21+q*13,12+q*8);g.fill();
  }
 }
}
function person(px,py,depth,ms){
 const size=lerp(105,162,Math.max(0,Math.min(1,depth)));
 const shadow=g.createRadialGradient(px,py+1,1,px,py+2,30+depth*9);
 shadow.addColorStop(0,'rgba(62,39,31,.5)');shadow.addColorStop(1,'rgba(65,44,36,0)');
 g.fillStyle=shadow;ellipse(px,py+2,31+depth*9,9+depth*3);g.fill();
 const pose=heroMotion.pose();
 if(document.body.dataset.gesture!==pose.state)document.body.dataset.gesture=pose.state;
 drawVisitorPose(g,visitor,pose,{x:px,y:py,size,face,night:tone==='night'});
 if(marketState.wrapped&&['market','town','entry'].includes(activeRoom))paintBag(px,py,size);
 else if(roadState.cider&&activeRoom==='town')paintRamune(g,px,py,size,face);
}
function paintBag(x,y,size){
 const m=size/150, side=face==='left'?-1:1;
 g.save();g.translate(x+side*size*.28,y-size*.22);g.scale(m,m);
 g.strokeStyle='#9b6541';g.lineWidth=2;g.beginPath();g.moveTo(-4,0);g.quadraticCurveTo(-5,-12,2,-9);g.quadraticCurveTo(6,-7,5,0);g.stroke();
 const c=g.createLinearGradient(-8,0,8,14);c.addColorStop(0,'#f4d2a0');c.addColorStop(1,'#af7347');
 g.fillStyle=c;g.strokeStyle='#825538';g.beginPath();g.moveTo(-8,-1);g.lineTo(8,0);g.lineTo(7,15);g.lineTo(-6,16);g.closePath();g.fill();g.stroke();g.restore();
}
function foreground(y){
 if(activeRoom!=='bath'){
  for(const poly of (m.occluders??[])){
   if(y<poly.below*H)continue;
   g.save();polygon(poly.edge);g.clip();g.drawImage(room,0,0,W,H);g.restore();
  }
  return;
 }
 if(y<H*.675)return;
 // The actual photographed posts and low sill occlude the atlas, not an opaque artificial bar.
 for(const edge of [
  [[.047,.785],[.356,.785],[.357,.712],[.371,.687],[.39,.687],[.393,.861],[.044,.861]],
  [[.601,.861],[.604,.684],[.628,.684],[.639,.708],[.638,.782],[.948,.778],[.946,.864]],
  [[.386,.715],[.607,.714],[.604,.742],[.388,.742]]
 ]){
   g.save();polygon(edge);g.clip();g.drawImage(room,0,0,W,H);g.restore();
 }
}
function npcSize(who){
 const z=who.at[1]/(m.rows-1),h=lerp(100,156,z);return [h*160/220,h];
}
function drawNpc(who,sprite){
 const [x,y]=xy(who.at),[w,h]=npcSize(who);
 const sway=ambientEver&&!reduce.matches?Math.sin(ambientClock*.0021+who.at[0])*.8:0;
 const sh=g.createRadialGradient(x,y,1,x,y,30);
 sh.addColorStop(0,'#4d302685');sh.addColorStop(1,'#4d302600');
 g.fillStyle=sh;ellipse(x,y+2,30,9);g.fill();
 g.save();if(tone==='night')g.filter='brightness(.83) saturate(.88)';
 g.drawImage(sprite,x-w/2,y-h*(214/220)-sway,w,h);g.restore();
 if(beside(who,cell)||talkTarget===who){
  g.save();g.fillStyle='#fff3da';g.strokeStyle='#65422c';g.lineWidth=1.7;
  ellipse(x,y-h-11,14,8);g.fill();g.stroke();
  for(const i of [-1,0,1]){g.fillStyle='#754b34';ellipse(x+i*5,y-h-11,1.16,1.16);g.fill();}
  g.restore();
 }
}
function render(ms){
 g.drawImage(room,0,0,W,H);
 const t=ambientClock/1000;
 if(ambientEver){
  paintSurface(g,surfaceLayer,t);
  if(groveLayer)paintGrove(g,groveLayer,t);
  paintAmbient(g,ambientLayer,W,H,t,tone==='night');
 }
 paintProps(g,propState,activeRoom,W,H,ms,{night:tone==='night',reduced:reduce.matches,plate:room});
 if(activeRoom==='town'){paintBusSign(g,tone==='night');paintVendor(g,roadState,m.spots.find(s=>s.id==='vending')?.fixture,ms,{reduced:reduce.matches});}
 waterFX(ms);
 paintFlow(g,activeRoom,m,W,H,ambientClock/1000,tapOn);
 let [x,y]=xy(cell),z=cell[1]/(m.rows-1);
 if(segment){
  const [tx,ty]=xy(segment.to),q=Math.min(1,segment.t/155);
  x=lerp(x,tx,q);y=lerp(y,ty,q);z=lerp(z,segment.to[1]/(m.rows-1),q);
 }
 if(destination&&segment){
  const [tx,ty]=xy(destination);
  g.strokeStyle='rgba(251,231,179,.8)';g.lineWidth=1.8;ellipse(tx,ty,12,5);g.stroke();
 }
 const ap=actor&&actorImage?xy(actor.at):null;
 if(ap&&ap[1]<=y)drawNpc(actor,actorImage);
 person(x,y,z,ms);
 if(ap&&ap[1]>y)drawNpc(actor,actorImage);
 foreground(Math.max(y,ap?.[1]??0));
}
function frame(ms){
 if(!m||loading){last=ms;requestAnimationFrame(frame);return;}
 const dt=last?Math.min(54,ms-last):0;last=ms;
 if(ambientMotion)ambientClock+=dt;
 const didMove=Boolean(segment);
 if(segment){
  segment.t+=dt;walkTick+=dt;
  if(segment.t>=155){
   cell=segment.to;segment=null;document.body.dataset.cell=cell.join(',');
   if(!queue.length&&!held.size)finished();
  }
 }
 if(!segment){
  const manual=[...held.values()].at(-1);
  if(manual)step(manual);
  else if(queue.length)start(queue.shift());
  else if(document.body.dataset.moving==='true')finished();
 }
 heroMotion.update(dt,{moving:Boolean(segment),reduced:reduce.matches,active:ambientMotion});
 refreshProps();refreshExtras();action.disabled=!waterAt();tapButton.hidden=!nearTap();
 if(actor&&actorImage)talkButton.disabled=loading;
 const propMoving=propsAnimating(propState,activeRoom,ms)||(activeRoom==='town'&&roadsideMoving(roadState,ms));
 if(needsPaint||didMove||segment||waterPulses.length||heroMotion.animating||propMoving||propWasAnimating||(ambientMotion&&ms-lastDraw>=32)){
   render(ms);lastDraw=ms;needsPaint=false;
 }
 propWasAnimating=propMoving;requestAnimationFrame(frame);
}
async function switchRoom(input,{arrive=null,fresh=false}={}){
 const slug=requested(input),wanted=rooms[slug];
 if(slug===activeRoom&&!loading)return;
 const ticket=++requestId;
 if(activeRoom&&!loading)positions.set(activeRoom,[...cell]);
 loading=true;closeBus();closeChat();held.clear();queue=[];segment=null;destination=null;spotTarget=null;talkTarget=null;
 const loader=$('#loading');loader.hidden=false;loader.textContent=wanted.label+'を準備中…';
 document.body.dataset.ready='loading';
 try{
  const [map,art,sprite]=await getRoom(slug);
  if(ticket!==requestId)return;
  const nextProjector=projector(map.projection);
  actor=cast[slug]??null;actorImage=sprite;
  m=withCast(map,actor);P=nextProjector;rawRoom=art;activeRoom=slug;
  talkButton.hidden=!actor;talkButton.disabled=false;
  if(actor){talkButton.textContent=actor.name+'と話す';document.body.dataset.npc=actor.id;}else delete document.body.dataset.npc;
  chooseLayers();
  const arrival=m.spots.find(s=>s.id===arrive)?.at;
  cell=arrival&&walkable(m,...arrival)?arrival:!fresh&&positions.has(slug)&&walkable(m,...positions.get(slug))?positions.get(slug):m.spawn;
  face='down';waterPulses=[];walkTick=0;heroMotion.reset();propWasAnimating=false;delete document.body.dataset.prop;
  mountSpots();
  const landmark=m.spots.find(s=>same(s.at,cell));
  if(landmark)describe(landmark);else finished();
  action.hidden=!m.water.length;tapButton.hidden=!nearTap();$('#map-download').href=wanted.map;
  for(const b of roomButtons)b.setAttribute('aria-pressed',String(b.dataset.room===slug));
  document.body.dataset.room=slug;
  document.body.dataset.cell=cell.join(',');
  document.body.dataset.moving='false';delete document.body.dataset.destination;delete document.body.dataset.touched;
  document.body.dataset.ready='true';
  const u=new URL(location.href);if(slug==='town')u.searchParams.delete('room');else u.searchParams.set('room',slug);
  history.replaceState(null,'',u);
  loader.hidden=true;loading=false;refreshProps();refreshExtras();
  render(performance.now());
 }catch(e){
  if(ticket!==requestId)return;
  loading=false;document.body.dataset.ready=activeRoom?'true':'error';
  loader.textContent=wanted.label+'を読み込めませんでした。別の部屋を選ぶか、もう一度お試しください。';
  console.error(e);
 }
}
(async()=>{
 try{
  visitor=await image('./art/visitor.webp');
  bind();for(const b of roomButtons)b.disabled=false;
  ambientButton.disabled=false;
  for(const b of timeButtons)b.disabled=false;
  setTone(tone);
  await switchRoom(new URL(location.href).searchParams.get('room'));
  requestAnimationFrame(frame);
 }catch(e){$('#loading').textContent='湯客を読み込めません。ページを再読み込みしてください。';document.body.dataset.ready='error';console.error(e);}
})();
