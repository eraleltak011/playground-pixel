import {changingTagAnchor,composeFurniture,createScaleSettings,entryBellAnchor,fixtureMask,hallwayCurtainHit,hallwayPostcardAnchor,mountScaleCheck,scaleProfiles} from './furniture-scale.js';
import './furniture-scale.css';
import {gestures,paintGestureProp,residentGesture} from './resident-gestures.js';
import {createCrowd,nearTownfolk,tickCrowd,townfolk} from './townfolk.js';
import {drawTownfolk,folkView,loadFolkArt,mountParts} from './townfolk-art.js';
import './townfolk.css';
import {createFieldnotes,frameAt,makeSnapshot} from './fieldnotes.js';
import {mountFieldnotes} from './fieldnotes-ui.js';
import './fieldnotes.css';
import {mountControlPresets} from './control-presets.js';
import './control-presets.css';
import {createErrands} from './errands.js';
import {mountErrandJournal} from './errand-ui.js';
import {passageThreshold,passageDestinations} from './bath-passage.js';
import {yuzuEnabled,YUZU_LIMITS,floatYuzu,winterLine,paintYuzuSeason} from './yuzu-season.js';
import './errands.css';
import {createLabCamera} from './lab-camera.js';
import {hitsNpc,npcGeometry,playerAtlasSize} from './character-scale.js';
import {walkCameraFor} from './walk-camera.js';
import {LAB_MODES,isSide,isTop,sceneFor,positionKey,paintTopVisitor} from './lab-modes.js';
import {outfitFor,drawCasual} from './outfit.js';
import {prepareBusPanes,paintBusPanes} from './bus-windows.js';
import {AREA_GROUPS,mountAreaPicker} from './area-picker.js';
import {mountPeople} from './people.js';
import './people.css';
import {paintNeighborhoodAmbient} from './neighborhood-ambient.js';
import {createNeighborhoodEvents,eventNear,playNeighborhoodEvent,paintNeighborhoodEvents,neighborhoodEventMoving} from './neighborhood-events.js';
import './area-picker.css';
import {createFacilityState,facilityAt,useFacility,facilityMoving,paintFacility,stationBoard,arrivingAt} from './facilities.js';
import {createRoadside,roadsideAt,roadmapAction,roadsideMoving,busStops,paintVendor,paintRamune,paintBusSign} from './roadside.js';
import {createMarketState,marketAction,applyMarketAction,marketBasket} from './market.js';
import {createVisitorMotion,drawVisitorPose} from './visitor-motion.js';
import {PROPS,createPropState,nearProp,propLabel,activateProp,propsAnimating,paintProps,chimeProp} from './props.js';
import {cast,withCast,beside,findApproach,castLine,castPose} from './cast.js';
import {paintBathLife} from './life-bath.js';
import {paintRoadLife} from './life-road.js';
import {paintCenterLife} from './life-center.js';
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
const camera=createLabCamera(W,H),testCard=$('#test-card');
const overviewButton=$('#overview-toggle');
let overview=false;
mountControlPresets($('#control-presets'),{body:document.body});
const same=(a,b)=>a?.[0]===b?.[0]&&a?.[1]===b?.[1], lerp=(a,b,q)=>a+(b-a)*q;
const keys={ArrowUp:'up',ArrowRight:'right',ArrowDown:'down',ArrowLeft:'left',w:'up',d:'right',s:'down',a:'left'};
const heroMotion=createVisitorMotion(),propState=createPropState(),propButton=$('#prop-toggle');
const funState=createFacilityState(),funButton=$('#facility-use'),journey=$('#bus-journey'),busButton=$('#bus-board');
const stationCard=$('#station-card'),busStrip=$('#bus-strip');let riding=false;
const initialBound=new URL(location.href).searchParams.get('bound');let busBound=initialBound==='town'?'town':'station',busRequested=false;
const arrivalLabel=()=>busBound==='town'?'湯屋前':'こね土中央駅';
const roadState=createRoadside(),roadButton=$('#road-use'),timeTable=$('#bus-card'),busRows=$('#bus-rows');
const marketState=createMarketState(),basketPanel=$('#basket-panel'),basketText=$('#basket-text'),marketButton=$('#market-use'),doorButton=$('#door-use');
const gestureButtons=[...document.querySelectorAll('[data-gesture]')];
let propWasAnimating=false;
let m,P,room,visitor,casualVisitor,topVisitor,cell,face='down',segment=null,queue=[],destination=null,spotTarget=null,walkTick=0,last=0,waterPulses=[];
const rooms={
 hallway:{label:'縁側廊下',map:'./maps/hallway.json',art:'./art/hallway.webp',note:'木の廊下を歩いて、のれんの先へ。庭のそばに絵はがきの棚。'},
 river:{label:'川辺の小公園',map:'./maps/river.json',art:'./art/river.webp',note:'裏通りの先、田んぼの向こうを見渡せる川のほとり。'},
 'lab-center':{label:'主人公中心・サイズ固定',map:'./map.json',art:'./art/room.webp',note:'キャラが画面中央に留まったまま、同じ大浴場の奥まで歩く。'},
 'lab-side':{label:'真横・左右スクロール',map:'./maps/bath-side.json',art:'./art/bath-side.webp',note:'左右に歩いて、浴槽の縁と洗い場を横から眺める。'},
 'lab-oblique':{label:'斜め・固定',map:'./map.json',art:'./art/room.webp',note:'いつもの斜め俯瞰。大浴場を引いた画面で比較する。'},
 'lab-top':{label:'完全見下ろし・固定',map:'./maps/bath-top.json',art:'./art/bath-top.webp',note:'真上から大浴場をひと目で見渡す。'},
 'lab-follow':{label:'完全見下ろし・追従',map:'./maps/bath-top.json',art:'./art/bath-top.webp',note:'同じ真上マップに寄って、歩くキャラを追いかける。'},
 bus:{label:'町内バスの車内',map:'./maps/bus.json',art:'./art/bus.webp',note:'窓とつり革の間を歩いて、降り口へ。'},
 'mall-food':{label:'駅前モール 1F 食品',map:'./maps/mall-food.json',art:'./art/mall-food.webp',note:'駅の改札とは別の入口。焼き菓子と手みやげ。'},
 'mall-style':{label:'駅前モール 2F 服と雑貨',map:'./maps/mall-style.json',art:'./art/mall-style.webp',note:'服と器を眺めて、奥のエスカレーターへ。'},
 'mall-books':{label:'駅前モール 3F 本とカフェ',map:'./maps/mall-books.json',art:'./art/mall-books.webp',note:'本を一冊選んで、窓際でひと息。'},
 lanes:{label:'裏通り',map:'./maps/lanes.json',art:'./art/lanes.webp',note:'表の県道を曲がった先。三つの扉が並ぶ。'},
 pachinko:{label:'パチンコ店',map:'./maps/pachinko.json',art:'./art/pachinko.webp',note:'古い台やランプを眺められる、ひっそりした店内。'},
 reuse:{label:'リユース店',map:'./maps/reuse.json',art:'./art/reuse.webp',note:'ラジオ、古い食器、誰かの大事だったもの。'},
 office:{label:'古いビル',map:'./maps/office.json',art:'./art/office.webp',note:'表札のよく読めない会社。受付には赤い電話。'},
 station:{label:'こね土中央駅・改札',map:'./maps/station.json',art:'./art/station.webp',note:'改札と売店のあるコンコース。駅前から帰りのバスに乗れる。'},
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
const picker=mountAreaPicker($('#area-picker'),{activeRoom:'town',disabled:true,availableRooms:Object.keys(rooms),onRoom:goShortcut});
const roomButtons=picker.roomButtons;
const cache=new Map(),positions=new Map(),renderCache=new Map();
const timeButtons=[...document.querySelectorAll('.time-switch button')];
let tone=new URL(location.href).searchParams.get('time')==='night'?'night':'day';
const seasonalButton=$('#season-toggle'),seasonNote=$('#season-note'),yuzuAction=$('#float-yuzu');
let season=yuzuEnabled(location.search);
const yuzuCounts=Object.create(null);
let rawRoom=null,surfaceLayer=null,groveLayer=null,busPanes=[];
let actor=null,actorImage=null,talkTarget=null,greetingAt=-Infinity;
const chat=$('#cast-chat'),talkButton=$('#cast-talk');
const questButton=$('#cast-quest'),questCue=$('#cast-cue'),journalHost=$('#errand-book'),questProp=$('#errand-prop');
let journalStorage;try{journalStorage=localStorage;}catch{}
const errands=createErrands(journalStorage),updateJournal=mountErrandJournal(journalHost,errands,guideErrand);
const people=mountPeople($('#people'),{cast,areas:AREA_GROUPS,go:goShortcut,storage:journalStorage});
const passage=$('#bath-passage'),passageLinks=$('#passage-links');
const events=createNeighborhoodEvents(),eventButton=$('#neighborhood-event');
const photoButton=$('#photo-capture'),photoBook=$('#fieldnotes'),photoSheet=document.createElement('canvas');
const furnitureStates=new Map();
let furniture=null;
let furniturePlates=null;
const updateScalePanel=mountScaleCheck($('#scale-check'),{
 walk(key){if(!scaleProfiles[activeRoom]||loading)return;const spot=m.spots.find(x=>x.id===scaleProfiles[activeRoom].steps[key]?.id);if(spot)choose(spot.at,spot);},
 toggle(key){
  if(!scaleProfiles[activeRoom]||loading||!furniturePlates?.[key])return;
  furniture[key]=!furniture[key];chooseLayers();needsPaint=true;
  updateScalePanel(activeRoom,furniturePlates,furniture);document.body.dataset.furniture=fixtureMask(furniture);
 }
});

const crowds=new Map(),folkTalk=$('#folk-talk'),folkChat=$('#folk-chat'),partsHost=$('#townfolk-parts');
let crowd=null,folkArt=null,folkChatId=null,loadedParts=null;
const castGesture=$('#cast-gesture'),folkGesture=$('#folk-gesture');
let manualGesture=null,wasManualGesture=false;
function playGesture(id){
 if(!gestures[id]||loading||riding)return;
 manualGesture={id,start:performance.now()/1000};
 note.textContent='しぐさ：'+gestures[id].label;live.textContent=note.textContent;needsPaint=true;
}
function motionFor(id,ms,{walking=false,onlyManual=false,rest=-Infinity}={}){
 const running=ambientMotion&&!reduce.matches, t=ambientClock/1000;
 if(manualGesture?.id===id){
  const explicit=residentGesture(id,ms/1000,{invoked:manualGesture.start,active:running,walking,onlyManual:true});
  if(explicit)return explicit;
 }
 return residentGesture(id,t,{invoked:rest,active:running,onlyManual,walking});
}
function gestureLabel(button,id){
 const spec=gestures[id];button.hidden=!spec;
 if(spec)button.textContent=spec.label;
}
castGesture.addEventListener('click',()=>{if(!chat.hidden&&actor)playGesture(actor.id);});
folkGesture.addEventListener('click',()=>{if(!folkChat.hidden&&folkChatId)playGesture(folkChatId);});

function ensureParts(){
 if(!loadedParts){
  loadedParts=loadFolkArt(image).then(art=>{folkArt=art;needsPaint=true;return art;}).catch(()=>null);
  mountParts(partsHost,loadedParts);
 }
 return loadedParts;
}
partsHost.addEventListener('toggle',()=>{if(partsHost.open)ensureParts();});
function closeFolk(){
 if(folkChatId){folkChatId=null;folkChat.hidden=true;}
}
function currentFolk(){return !loading&&!riding&&!segment&&!queue.length&&folkArt?nearTownfolk(crowd,cell):null;}
function refreshFolk(){
 const person=currentFolk();
 const label=person?person.bio.name+'と話す':'';
 folkTalk.hidden=!person||!folkChat.hidden||!chat.hidden;
 if(folkTalk.textContent!==label)folkTalk.textContent=label;
}
folkTalk.addEventListener('click',()=>{
 const p=currentFolk();if(!p)return;
 closeChat();folkChatId=p.bio.id;
 $('#folk-name').textContent=p.bio.name;
 $('#folk-line').textContent=tone==='night'?p.bio.nightLine:p.bio.line;
 folkChat.hidden=false;gestureLabel(folkGesture,p.bio.id);playGesture(p.bio.id);refreshFolk();
});
$('#folk-close').addEventListener('click',()=>{closeFolk();refreshFolk();if(!folkTalk.hidden)folkTalk.focus({preventScroll:true});});

const photos=createFieldnotes(journalStorage);
const updatePhotos=mountFieldnotes(photoBook,photos,motif=>{
 if(loading||riding)return;
 if(activeRoom!==motif.room){goShortcut(motif.room);return;}
 const spot=m?.spots.find(s=>s.id===motif.spot);
 if(spot)choose(spot.at,spot);
});
updatePhotos();
function photoContext(){
 return {room:activeRoom,cell,map:m,tone,ready:!loading&&!riding&&!segment&&!queue.length};
}
function refreshPhoto(){
 const f=frameAt(photoContext());
 photoButton.hidden=!f;photoButton.disabled=!f?.available;
 if(!f)return;
 const label=!f.available?(f.motif.tone==='day'?'昼に撮れる場所':'夜に撮れる場所'):photos.get(f.motif.id)?'景色を撮り直す':'景色を撮る';
 if(photoButton.textContent!==label)photoButton.textContent=label;
}
photoButton.addEventListener('click',()=>{
 const context=photoContext();
 if(!frameAt(context)?.available)return;
 let image;
 try{render(performance.now());image=makeSnapshot(canvas,photoSheet);}catch{}
 const result=photos.capture(context,image);
 if(!result){note.textContent=live.textContent='写真を撮れませんでした。もう一度お試しください。';return;}
 updatePhotos();refreshPhoto();
 const text=(result.replaced?'撮り直しました。':'写真帖に「'+result.motif.title+'」を追加。'+(result.done?' 4枚そろいました！':''))+
  (result.saved?'':' この写真はページを開いている間だけ残ります。');
 note.textContent=live.textContent=text;
});

let passageRoom=null;
function guideErrand(next){
 if(loading||riding)return;
 if(activeRoom!==next.room){goShortcut(next.room);return;}
 if(next.actor&&actor?.id===next.actor){talkTo();return;}
 const spot=m?.spots.find(s=>s.id===next.spot);
 if(spot)choose(spot.at,spot);
}
function atPassage(){
 return activeRoom!=='entry'&&!loading&&!riding&&!segment&&!queue.length&&cell&&m?.spots.some(s=>s.id===passageThreshold(activeRoom)&&same(s.at,cell));
}
function refreshPassage(){
 const at=atPassage();
 passage.hidden=!at;
 if(!at||passageRoom===activeRoom)return;
 passageRoom=activeRoom;
 passageLinks.replaceChildren(...passageDestinations(activeRoom).map(([room,label])=>{
  const b=document.createElement('button');b.type='button';b.textContent=label+'へ';
  b.addEventListener('click',()=>{
   if(atPassage())switchRoom(room,{arrive:arrivingAt(room,activeRoom),fresh:true});
  });
  return b;
 }));
}
function applyErrand(context,inChat=false){
 const result=errands.advance(context);if(!result)return;
 const text=result.line+(result.stamp?` 「${result.stamp}」を手帳に押しました。`:'');
 updateJournal();needsPaint=true;
 if(inChat){
  questCue.textContent=text;questCue.hidden=false;
  if(document.activeElement===questButton)$('#cast-close').focus({preventScroll:true});
  questButton.hidden=true;
 }else{
  live.textContent=text;note.textContent=text;
  if(document.activeElement===questProp)journalHost.querySelector('summary').focus({preventScroll:true});
 }
 refreshErrandProp();
}
function errandPropAt(){
 if(riding||loading||segment||queue.length||!m||activeRoom!=='bus')return null;
 if(!m.spots.some(s=>s.id==='window'&&same(s.at,cell)))return null;
 return errands.nextAt({room:activeRoom,spot:'window'});
}
function refreshErrandProp(){
 const q=errandPropAt();questProp.hidden=!q;
 if(q&&questProp.textContent!==q.next.button)questProp.textContent=q.next.button;
}
questProp.addEventListener('click',()=>{if(errandPropAt())applyErrand({room:activeRoom,spot:'window'});});
questButton.addEventListener('click',()=>{
 if(!chat.hidden&&!loading&&!riding&&!segment&&actor&&beside(actor,cell)&&document.body.dataset.speaker===actor.id){
  applyErrand({room:activeRoom,actor:actor.id},true);
 }
});
function closeChat(){
 if(!chat.hidden){chat.hidden=true;delete document.body.dataset.speaker;}
}
function speak(who){
 if(!who||!actor||who.id!==actor.id)return;
 closeFolk();
 people.meet(who.id);
 $('#cast-name').textContent=who.name;$('#cast-line').textContent=currentCastLine(who);$('#cast-portrait').src=actorImage.currentSrc||actorImage.src;
 greetingAt=ambientClock/1000;needsPaint=true;
 questCue.hidden=true;
 const q=errands.nextAt({room:activeRoom,actor:who.id});
 questButton.hidden=!q;if(q)questButton.textContent=q.next.button;
 chat.hidden=false;document.body.dataset.speaker=who.id;gestureLabel(castGesture,who.id);playGesture(who.id);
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
 const scene=sceneFor(activeRoom),key=scene+':'+tone+(scaleProfiles[activeRoom]?':'+fixtureMask(furniture):'');
 if(!renderCache.has(key)){
  const art=scaleProfiles[activeRoom]?composeFurniture(rawRoom,furniturePlates,furniture,document.createElement('canvas')):rawRoom;
  const plate=prepareLightPlate(art,scene,tone,W,H);
  renderCache.set(key,{
   plate,
   ambient:['bath-top','bath-side'].includes(scene)?null:prepareAmbient(plate,scene,W,H),
   surface:prepareSurface(plate,m,W,H),
   panes:activeRoom==='bus'?prepareBusPanes(plate,m,W,H):[],
   grove:activeRoom==='outdoor'?prepareGrove(plate,W,H,rawRoom):null
  });
 }
 const layers=renderCache.get(key);
 room=layers.plate;ambientLayer=layers.ambient;surfaceLayer=layers.surface;groveLayer=layers.grove;busPanes=layers.panes;
}
function setTone(input){
 const match=input==='night'?'night':'day';
 const changed=tone!==match;tone=match;
 for(const b of timeButtons)b.setAttribute('aria-pressed',String(b.dataset.time===tone));
 document.body.dataset.time=tone;
 const guest=crowd?.people.find(p=>p.bio.id===folkChatId);if(guest)$('#folk-line').textContent=tone==='night'?guest.bio.nightLine:guest.bio.line;
 if(changed&&rawRoom&&!loading){
  chooseLayers();needsPaint=true;
  if(actor&&!chat.hidden)$('#cast-line').textContent=currentCastLine(actor);
 }
 const url=new URL(location.href);
 if(tone==='night')url.searchParams.set('time','night');else url.searchParams.delete('time');
 history.replaceState(null,'',url);
}
function currentCastLine(who){return winterLine(season,who.id)||castLine(who,tone==='night');}
function updateSeason(){
 seasonalButton.setAttribute('aria-pressed',String(season));
 seasonNote.hidden=!season;
 document.body.dataset.season=season?'yuzu':'regular';
 document.body.dataset.yuzuAdded=String(Object.values(yuzuCounts).reduce((n,v)=>n+v,0));
 const url=new URL(location.href);
 if(season)url.searchParams.set('season','yuzu');else url.searchParams.delete('season');
 history.replaceState(null,'',url);
 if(actor&&!chat.hidden)$('#cast-line').textContent=currentCastLine(actor);
 needsPaint=true;
}
seasonalButton.addEventListener('click',()=>{season=!season;updateSeason();refreshYuzuAction();});
function refreshYuzuAction(){
 const visible=season&&activeRoom==='bath'&&!loading;
 yuzuAction.hidden=!visible;
 if(!visible)return;
 const pool=waterAt();
 const full=pool&&(yuzuCounts[pool.id]??0)>=YUZU_LIMITS[pool.id];
 yuzuAction.disabled=!pool||Boolean(full);
 const label=full?'この湯船には柚子がいっぱい':'柚子をもうひとつ浮かべる';
 if(yuzuAction.textContent!==label)yuzuAction.textContent=label;
}
yuzuAction.addEventListener('click',()=>{
 if(!season||activeRoom!=='bath')return;
 const pool=waterAt();
 if(!pool||!floatYuzu(yuzuCounts,pool.id))return;
 touchWater();
 live.textContent='ころん。柚子をひとつ浮かべました。';
 note.textContent='柚子のまわりに、あたたかい湯の輪が広がる。';
 updateSeason();refreshYuzuAction();
});
const ambientButton=$('#ambient-toggle');
const preferenceKey='clay-bath-ambient-v1';
const tapButton=$('#tap-toggle');
let tapOn=true;
function nearTap(){
 if(sceneFor(activeRoom)!=='bath'||loading||segment||!cell)return false;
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
  const who=cast[sceneFor(slug)];
  cache.set(slug,Promise.all([fetch(r.map).then(res=>{if(!res.ok)throw Error('map '+res.status);return res.json()}),image(r.art),who?image(who.art).catch(()=>null):Promise.resolve(null),scaleProfiles[slug]?Promise.all(Object.entries(scaleProfiles[slug].steps).filter(([,d])=>d.art).map(async ([key,d])=>[key,await image(d.art).catch(()=>null)])).then(Object.fromEntries):null]).catch(e=>{cache.delete(slug);throw e;}));
 }
 return cache.get(slug);
}
function image(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;});}
function xy([x,y]){const p=P.screen((x+.5)/m.cols,(y+.5)/m.rows);return [p[0]*W,p[1]*H];}
function playerFoot(){
 const [x,y]=xy(cell);
 if(!segment)return [x,y];
 const [tx,ty]=xy(segment.to),q=Math.min(1,segment.t/155);
 return [lerp(x,tx,q),lerp(y,ty,q)];
}
function resetView(slug){
 const lab=LAB_MODES[slug],profile=lab?{mode:lab.camera}:walkCameraFor(slug,overview);
 camera.reset(profile.mode,...playerFoot(),profile);
 document.body.dataset.camera=profile.mode;
 overviewButton.hidden=Boolean(lab);
 overviewButton.setAttribute('aria-pressed',String(!lab&&overview));
}
overviewButton.addEventListener('click',()=>{
 if(loading||!cell||LAB_MODES[activeRoom])return;
 overview=!overview;resetView(activeRoom);needsPaint=true;
});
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
 if(riding||loading||!m)return;
 const path=route(m,pathFrom(),to);
 if(path===null)return;
 closeBus();closeChat();held.clear();queue=path;destination=to;spotTarget=spot;talkTarget=speaker;
 if(!path.length&&!segment){finished();return;}
 document.body.dataset.moving='true';document.body.dataset.destination=to.join(',');
}
function start(next){
 closeFolk();
 if(!walkable(m,...next))return;
 const [x,y]=cell,[nx,ny]=next;
 face=Object.keys(deltas).find(k=>{const [dx,dy]=deltas[k];return nx===x+dx&&ny===y+dy;})??face;
 segment={from:cell,to:next,t:0};document.body.dataset.moving='true';
}
function step(dir){
 if(riding||loading||!m||(isSide(activeRoom)&&dir!=='left'&&dir!=='right'))return;
 face=dir;needsPaint=true;talkTarget=null;closeChat();closeBus();
 const [dx,dy]=deltas[dir],[x,y]=cell;
 queue=[];spotTarget=null;destination=null;
 const next=[x+dx,y+dy];
 if(walkable(m,...next))start(next);
}
const motionNames={dab:'タオルで頬を拭いた。',cheer:'思わず両手をあげた。',skip:'ぽん、と小さく跳ねた。'};
function gesture(id){
 if(!m||loading||riding||(id==='dab'&&outfitFor(activeRoom)==='casual')||!heroMotion.trigger(id))return;
 needsPaint=true;live.textContent=motionNames[id];
}
const doorTitles={'mall-food':'駅前モールに入る','mall-style':'2階へ上がる','mall-books':'3階へ上がる',entry:'銭湯に入る',market:'スーパーに入る',town:'県道へ戻る',changing:'のれんをくぐる',lanes:'裏通りへ進む',pachinko:'パチンコ店に入る',reuse:'リユース店に入る',office:'古いビルに入る'};
function doorLabel(spot){
 if(activeRoom==='bus')return arrivalLabel()+'で降りる';
 if(activeRoom==='hallway')return rooms[spot.room].label+'へ進む';
 if(spot.room==='hallway')return '縁側廊下へ出る';
 if(spot.room==='river')return '川辺の小公園へ進む';
 if(spot.id==='stairs-down')return (spot.room==='mall-food'?'1':'2')+'階へ下りる';
 if(activeRoom==='mall-food'&&spot.room==='station')return '駅のコンコースへ戻る';
 return activeRoom==='station'&&spot.room==='town'?'帰りのバスに乗る':spot.room==='lanes'&&activeRoom!=='town'?'裏通りへ出る':doorTitles[spot.room]??rooms[spot.room].label+'へ';
}
function doorAt(){return !riding&&!loading&&!segment&&cell&&m?.spots.find(s=>same(s.at,cell)&&((activeRoom==='bus'&&s.id==='alight')||(s.room&&Object.hasOwn(rooms,s.room))));}
function goDoor(){
 const spot=doorAt();if(!spot)return;
 if(activeRoom==='bus'&&spot.id==='alight'){leaveBus();return;}
 if(activeRoom==='station'&&spot.room==='town'){ride('town');return;}
 switchRoom(spot.room,{arrive:arrivingAt(spot.room,activeRoom),fresh:true});
}
function marketAt(){return !loading&&!segment&&m?marketAction(m,cell,marketState):null;}
function useMarket(){
 const result=applyMarketAction(marketState,marketAt());
 if(!result.changed)return;
 note.textContent=result.message;live.textContent=result.message;needsPaint=true;
 if(marketState.wrapped)heroMotion.trigger('cheer');
 refreshExtras();
}
function roadAt(){return !riding&&!loading&&!segment&&roadsideAt(m,cell);}
function closeBus(){timeTable.hidden=true;roadState.timetable=false;stationCard.hidden=true;}
function selectRide(to){busBound=to;busRequested=false;}
function goShortcut(slug){
 if(riding||loading)return false;
 if(slug==='bus'&&activeRoom!=='bus')selectRide(['station','mall-food','mall-style','mall-books'].includes(activeRoom)?'town':'station');
 switchRoom(slug);
}
async function ride(to){
 if(riding||loading||!((activeRoom==='town'&&to==='station'&&roadAt()?.id==='bus-stop')||(activeRoom==='station'&&to==='town'&&doorAt()?.room==='town')))return;
 selectRide(to);closeBus();closeChat();held.clear();queue=[];destination=null;spotTarget=null;talkTarget=null;riding=true;
 picker.setDisabled(true);document.body.dataset.bus='boarding';
 $('#journey-text').textContent=arrivalLabel()+'行きのバスに乗った。';journey.hidden=false;
 try{
  await Promise.all([new Promise(resolve=>setTimeout(resolve,reduce.matches?0:420)),getRoom('bus')]);
  await switchRoom('bus',{fresh:true});
  if(activeRoom==='bus'){document.body.dataset.bus='aboard';live.textContent=arrivalLabel()+'行き。車内を歩いて、降り口へ。';}
  else delete document.body.dataset.bus;
 }catch{delete document.body.dataset.bus;live.textContent='バスの車内を読み込めませんでした。';}
 finally{riding=false;journey.hidden=true;picker.setDisabled(false);refreshExtras();}
}
async function leaveBus(){
 if(riding||loading||activeRoom!=='bus'||doorAt()?.id!=='alight')return;
 const to=busBound, label=arrivalLabel();
 document.body.dataset.bus='alighting';
 await switchRoom(to,{fresh:true,arrive:arrivingAt(to,'bus')});
 if(activeRoom===to){document.body.dataset.bus='arrived';live.textContent=label+'に着いた。';}
}
function funAt(){return !riding&&!loading&&!segment&&facilityAt(m,cell);}
function useFun(){
 const p=funAt();let text=useFacility(funState,p,performance.now());if(!text)return;
 if(activeRoom==='bus'&&p.place.id==='stop-button'){if(!busRequested)chimeProp({id:'bell'});busRequested=true;document.body.dataset.bus='requested';text='ピンポン。次は、'+arrivalLabel()+'。降り口へどうぞ。';}
 note.textContent=text;live.textContent=text;needsPaint=true;document.body.dataset.facility=p.id;
 if(p.id==='station'){
  $('#station-rows').replaceChildren(...stationBoard.map(row=>{
   const tr=document.createElement('tr');
   row.forEach((label,i)=>{const el=document.createElement(i===0?'th':'td');if(i===0)el.scope='row';el.textContent=label;tr.append(el);});return tr;
  }));
  stationCard.hidden=false;$('#station-close').focus({preventScroll:true});
 }
}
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
 refreshFolk();
 refreshPhoto();
 refreshErrandProp();
 refreshPassage();
 refreshYuzuAction();
 const e=neighborhoodEventAt();
 eventButton.hidden=!e;
 if(e&&eventButton.textContent!==e.label)eventButton.textContent=e.label;
 busStrip.hidden=activeRoom!=='bus';if(!busStrip.hidden){const t=arrivalLabel()+' 行き'+(busRequested?' ／ 降車ボタン 点灯':'');if(busStrip.textContent!==t)busStrip.textContent=t;}
 const visible=activeRoom==='market',p=marketAt(),d=doorAt(),k=marketBasket(marketState),road=roadAt(),fun=funAt();
 funButton.hidden=!fun;if(fun&&funButton.textContent!==fun.label)funButton.textContent=fun.label;
 roadButton.hidden=!road;if(road&&roadButton.textContent!==road.label)roadButton.textContent=road.label;
 basketPanel.hidden=!(visible||(k.wrapped&&['town','entry'].includes(activeRoom)));marketButton.hidden=!p;marketButton.disabled=!p||p.disabled;
 if(basketText.textContent!==k.label)basketText.textContent=k.label;
 if(p&&marketButton.textContent!==p.label)marketButton.textContent=p.label;
 if(basketPanel.dataset.count!==String(k.count))basketPanel.dataset.count=String(k.count);
 basketPanel.dataset.wrapped=String(k.wrapped);
 doorButton.hidden=!d;
 if(d&&doorButton.textContent!==doorLabel(d))doorButton.textContent=doorLabel(d);
}
function neighborhoodEventAt(){return loading||riding||segment||queue.length||!m?null:eventNear(activeRoom,cell,m);}
eventButton.addEventListener('click',()=>{
 const e=neighborhoodEventAt();if(!e)return;
 const text=playNeighborhoodEvent(events,e,performance.now());
 if(!text)return;
 note.textContent=text;live.textContent=text;needsPaint=true;
 document.body.dataset.neighborhoodEvent=e.id??activeRoom;
});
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
 for(const b of gestureButtons){b.hidden=b.dataset.gesture==='dab'&&(outfitFor(activeRoom)==='casual'||isTop(activeRoom));b.disabled=reduce.matches||(!!segment&&b.dataset.gesture!=='skip');}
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

 for(const b of timeButtons)b.addEventListener('click',()=>setTone(b.dataset.time));
 action.addEventListener('click',touchWater);
 propButton.addEventListener('click',useProp);
 doorButton.addEventListener('click',goDoor);marketButton.addEventListener('click',useMarket);roadButton.addEventListener('click',useRoad);
 $('#bus-close').addEventListener('click',()=>{closeBus();if(!roadButton.hidden)roadButton.focus({preventScroll:true});});
 busButton.addEventListener('click',()=>ride('station'));funButton.addEventListener('click',useFun);
 $('#station-close').addEventListener('click',()=>{closeBus();if(!funButton.hidden)funButton.focus({preventScroll:true});});
 for(const b of gestureButtons)b.addEventListener('click',()=>gesture(b.dataset.gesture));
 window.addEventListener('keydown',e=>{
  if(riding||loading||!m||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLButtonElement&&e.key===' ')return;
  const k=e.key,dir=keys[k]??keys[k.toLowerCase()];
  if(k==='Escape'&&(!timeTable.hidden||!stationCard.hidden)){closeBus();return;}
  if(k.toLowerCase()==='e'&&!e.repeat){if(doorAt())goDoor();else if(roadAt())useRoad();else if(funAt())useFun();else if(marketAt())useMarket();else if(propAt())useProp();else touchWater();return;}
  if(!dir||(isSide(activeRoom)&&dir!=='left'&&dir!=='right'))return;e.preventDefault();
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
  if(riding||loading||!P){down=null;return;}
  if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>11){down=null;return;}down=null;
  const box=canvas.getBoundingClientRect();
  const [px,py]=camera.screenToWorld((e.clientX-box.left)*W/box.width,(e.clientY-box.top)*H/box.height);
  if(actor&&actorImage){
   const [ax,ay]=xy(actor.at);
   if(hitsNpc(px-ax,py-ay,actorGeometry(actor))){talkTo();return;}
  }
  const adjusted=activeRoom==='hallway'&&!!(furniture?.thresholds&&furniturePlates?.thresholds);
  const gate=m.spots.find(s=>{const hit=hallwayCurtainHit(s,adjusted);return hit&&px/W>=hit[0]&&py/H>=hit[1]&&px/W<=hit[2]&&py/H<=hit[3];});
  if(gate){if(doorAt()===gate)goDoor();else if(funAt()?.place===gate&&same(gate.at,cell))useFun();else choose(gate.at,gate);return;}
  const [u,v]=P.floor(px/W,(isSide(activeRoom)?xy(cell)[1]:py)/H);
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
  const bath=sceneFor(activeRoom)==='bath';
  const span=bath?(main?330:137):Math.max(100,(Math.max(...xs)-Math.min(...xs))*W*.68);
  const depth=bath?(main?124:35):Math.max(35,(Math.max(...ys)-Math.min(...ys))*H*.72);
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
 if(isTop(activeRoom)&&topVisitor){paintTopVisitor(g,topVisitor,heroMotion.pose(),{x:px,y:py,face,night:tone==='night'});return;}
 const centered=document.body.dataset.camera==='center';
 const size=inGameAtlasSize(depth);
 if(centered)depth=.5;
 const shadow=g.createRadialGradient(px,py+1,1,px,py+2,30+depth*9);
 shadow.addColorStop(0,'rgba(62,39,31,.5)');shadow.addColorStop(1,'rgba(65,44,36,0)');
 g.fillStyle=shadow;ellipse(px,py+2,31+depth*9,9+depth*3);g.fill();
 const pose=heroMotion.pose();
 if(document.body.dataset.gesture!==pose.state)document.body.dataset.gesture=pose.state;
 const opts={x:px,y:py,size,face,night:tone==='night'};
 if(outfitFor(activeRoom)==='bathwear'||!casualVisitor)drawVisitorPose(g,visitor,pose,opts);else drawCasual(g,casualVisitor,pose,opts);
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
function paintErrandFind(){
 if(activeRoom!=='bus'||!errands.nextAt({room:'bus',spot:'window'}))return;
 const windowSpot=m.spots.find(s=>s.id==='window');
 if(!windowSpot)return;
 const [x,y]=xy(windowSpot.at),scale=1/camera.current.zoom;
 g.save();g.translate(x-20*scale,y-9*scale);g.scale(scale,scale);g.rotate(-.24);
 g.fillStyle='#2e43568a';ellipse(0,7,32,6);g.fill();
 g.strokeStyle='#c69c72';g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(13,1);g.lineTo(25,1);g.quadraticCurveTo(37,1,33,-8);g.quadraticCurveTo(30,-12,27,-8);g.stroke();
 g.fillStyle='#587f9c';g.strokeStyle='#253d54';g.lineWidth=1.7;g.beginPath();g.moveTo(-32,3);g.quadraticCurveTo(-4,-12,17,-5);g.lineTo(18,4);g.quadraticCurveTo(-2,7,-32,3);g.fill();g.stroke();
 g.strokeStyle='#bad9e3';g.beginPath();g.moveTo(-13,2);g.lineTo(4,-2);g.stroke();g.restore();
}
function foreground(y){
 if(sceneFor(activeRoom)!=='bath'){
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
function inGameAtlasSize(depth){
 return playerAtlasSize({centered:document.body.dataset.camera==='center',zoom:camera.current.zoom,side:isSide(activeRoom),lab:!!LAB_MODES[activeRoom],depth});
}
function actorGeometry(who){
 return npcGeometry(who.id,inGameAtlasSize(who.at[1]/Math.max(1,m.rows-1)));
}
function drawNpc(who,sprite,ms){
 const [x,y]=xy(who.at),shape=actorGeometry(who);
 const near=beside(who,cell),t=ambientClock/1000;
 const pose=castPose(who,t,{active:ambientMotion&&!reduce.matches,close:near,greeting:who.id==='keeper'?-Infinity:greetingAt});
 const action=motionFor(who.id,ms);
 const lean=pose.lean+(action?.lean??0), breathe=pose.breathe+(action?.compress??0);
 const r=(shape.right-shape.left)*.47;
 const sh=g.createRadialGradient(x,y,1,x,y,r);
 sh.addColorStop(0,'#4d302685');sh.addColorStop(1,'#4d302600');
 g.fillStyle=sh;ellipse(x,y+2,r,r*.33);g.fill();
 g.save();g.translate(x,y);g.rotate(lean);g.scale(1,breathe);
 if(tone==='night')g.filter='brightness(.83) saturate(.88)';
 g.drawImage(sprite,shape.drawX,shape.drawY,shape.width,shape.height);
 paintGestureProp(g,action,{scale:shape.visible/200});g.restore();
 if(near||talkTarget===who){
  g.save();g.fillStyle='#fff3da';g.strokeStyle='#65422c';g.lineWidth=1.7;
  const bubbleY=y-shape.visible*breathe-13;
  ellipse(x,bubbleY,14,8);g.fill();g.stroke();
  for(const i of [-1,0,1]){g.fillStyle='#754b34';ellipse(x+i*5,bubbleY,1.16,1.16);g.fill();}
  g.restore();
 }
}
function folkFoot(guest){
 const [x,y]=xy(guest.cell);
 if(!guest.walk)return [x,y];
 const [tx,ty]=xy(guest.walk.to),q=Math.min(1,guest.walk.time/guest.walk.duration);
 return [lerp(x,tx,q),lerp(y,ty,q)];
}
function paintFolk(guest,x,y,ms){
 const size=inGameAtlasSize(.5);
 const radius=size*.21;
 const sh=g.createRadialGradient(x,y+1,0,x,y+1,radius);
 sh.addColorStop(0,'#46302366');sh.addColorStop(1,'#46302300');
 g.fillStyle=sh;ellipse(x,y+1,radius,radius*.36);g.fill();
 const gesture=motionFor(guest.bio.id,ms,{walking:!!guest.walk,onlyManual:true,rest:guest.gestureAt});
 drawTownfolk(g,folkArt,guest.bio.look,{x,y,size,face:guest.facing,night:tone==='night',moving:!!guest.walk,gait:guest.gait,lean:gesture?.lean??0,compress:gesture?.compress??0});
 g.save();g.translate(x,y);if(tone==='night')g.filter='brightness(.83) saturate(.9)';
 paintGestureProp(g,gesture,{scale:size/220,flip:guest.facing==='left'?-1:1});g.restore();
}
function render(ms){
 const c=camera.current;g.save();g.scale(c.zoom,c.zoom);g.translate(-c.x,-c.y);
 g.drawImage(room,0,0,W,H);
 const t=ambientClock/1000;
 const bellAnchor=activeRoom==='entry'?entryBellAnchor({adjusted:!!(furniture?.counter&&furniturePlates?.counter)}):null;
 if(activeRoom==='bus'&&ambientMotion&&!reduce.matches&&!busRequested)paintBusPanes(g,busPanes,t);
 if(ambientEver){
  paintSurface(g,surfaceLayer,t);
  if(groveLayer)paintGrove(g,groveLayer,t);
  if(ambientLayer)paintAmbient(g,ambientLayer,W,H,t,tone==='night');
 }
 if(ambientMotion&&!reduce.matches){
  const options={night:tone==='night',bellAnchor},scene=sceneFor(activeRoom);
  paintBathLife(g,scene,W,H,t,options);
  paintRoadLife(g,scene,W,H,t,options);
  paintCenterLife(g,scene,W,H,t,options);
  paintNeighborhoodAmbient(g,scene,W,H,t,options.night);
 }
 paintProps(g,propState,activeRoom,W,H,ms,{night:tone==='night',reduced:reduce.matches,plate:room,bellAnchor,tagAnchor:activeRoom==='changing'?changingTagAnchor(!!(furniture?.basketRack&&furniturePlates?.basketRack)):null});
 if(activeRoom==='town'){paintBusSign(g,tone==='night');paintVendor(g,roadState,m.spots.find(s=>s.id==='vending')?.fixture,ms,{reduced:reduce.matches});}
 paintFacility(g,funState,m,ms,reduce.matches);
 waterFX(ms);
 paintFlow(g,sceneFor(activeRoom),m,W,H,ambientClock/1000,tapOn);
 if(season)paintYuzuSeason(g,activeRoom,m,W,H,{t,night:tone==='night',motion:ambientMotion&&!reduce.matches,counts:yuzuCounts});
 paintNeighborhoodEvents(g,events,m,ms,{night:tone==='night',reduced:reduce.matches||!ambientMotion,
  postcardAnchor:hallwayPostcardAnchor(activeRoom==='hallway'&&!!(furniture?.postcards&&furniturePlates?.postcards))});
 paintErrandFind();
 const [x,y]=playerFoot();
 let z=cell[1]/Math.max(1,m.rows-1);
 if(segment){
  const q=Math.min(1,segment.t/155);
  z=lerp(z,segment.to[1]/Math.max(1,m.rows-1),q);
 }
 if(destination&&segment){
  const [tx,ty]=xy(destination);
  g.strokeStyle='rgba(251,231,179,.8)';g.lineWidth=1.8;ellipse(tx,ty,12,5);g.stroke();
 }
 const painters=[];
 if(actor&&actorImage)painters.push([xy(actor.at)[1],()=>drawNpc(actor,actorImage,ms)]);
 painters.push([y,()=>person(x,y,z,ms)]);
 if(crowd&&folkArt)for(const guest of crowd.people){
  const [gx,gy]=folkFoot(guest);painters.push([gy,()=>paintFolk(guest,gx,gy,ms)]);
 }
 painters.sort((a,b)=>a[0]-b[0]);for(const [,draw] of painters)draw();
 foreground(painters.at(-1)[0]);g.restore();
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
 const crowdMoving=folkArt&&tickCrowd(crowd,dt,{tone,avoid:[cell,segment?.to],paused:reduce.matches||!ambientMotion,chatId:folkChatId,now:ambientClock/1000});
 if(crowd){const trace=crowd.people.map(p=>p.bio.id+':'+p.cell.join(',')+(p.walk?'*':'')).join('|');if(document.body.dataset.townfolk!==trace)document.body.dataset.townfolk=trace;const profiles=crowd.people.map(p=>p.bio.id+':'+folkView(p.facing)).join('|');if(document.body.dataset.folkViews!==profiles)document.body.dataset.folkViews=profiles;}
 heroMotion.update(dt,{moving:Boolean(segment),reduced:reduce.matches,active:ambientMotion&&outfitFor(activeRoom)==='bathwear'});
 refreshProps();refreshExtras();action.disabled=!waterAt();tapButton.hidden=!nearTap();
 if(actor&&actorImage)talkButton.disabled=loading;
 const cameraWasMoving=camera.moving;
 const cam=camera.update(...playerFoot(),dt,{reduced:reduce.matches,face});
 if(document.body.dataset.face!==face)document.body.dataset.face=face;
 const cameraKey=[cam.x.toFixed(2),cam.y.toFixed(2),cam.zoom].join(',');if(document.body.dataset.cameraView!==cameraKey)document.body.dataset.cameraView=cameraKey;
 const isManual=!!manualGesture&&ms/1000-manualGesture.start<gestures[manualGesture.id].duration;
 if(manualGesture&&!isManual)manualGesture=null;
 const poseStatus=isManual?manualGesture.id:'';
 if(document.body.dataset.gestureReplay!==poseStatus)document.body.dataset.gestureReplay=poseStatus;
 const manualChanged=isManual||wasManualGesture;
 wasManualGesture=isManual;
 const propMoving=manualChanged||facilityMoving(funState,activeRoom,ms)||propsAnimating(propState,activeRoom,ms)||(ambientMotion&&!reduce.matches&&neighborhoodEventMoving(events,activeRoom,ms))||(activeRoom==='town'&&roadsideMoving(roadState,ms));
 if(needsPaint||didMove||crowdMoving||segment||camera.moving||cameraWasMoving||waterPulses.length||heroMotion.animating||propMoving||propWasAnimating||(ambientMotion&&ms-lastDraw>=32)){
   render(ms);lastDraw=ms;needsPaint=false;
 }
 propWasAnimating=propMoving;requestAnimationFrame(frame);
}
async function switchRoom(input,{arrive=null,fresh=false}={}){
 const slug=requested(input),wanted=rooms[slug];
 if(slug===activeRoom&&!loading)return;
 const ticket=++requestId;
 if(activeRoom&&!loading)positions.set(positionKey(activeRoom),[...cell]);
 loading=true;closeBus();closeChat();closeFolk();manualGesture=null;held.clear();queue=[];segment=null;destination=null;spotTarget=null;talkTarget=null;
 const loader=$('#loading');loader.hidden=false;loader.textContent=wanted.label+'を準備中…';
 document.body.dataset.ready='loading';
 try{
  const [map,art,sprite,fixturesLoaded]=await getRoom(slug);
  if(ticket!==requestId)return;
  const nextProjector=projector(map.projection);
  actor=sprite?cast[sceneFor(slug)]??null:null;actorImage=sprite;greetingAt=-Infinity;
  m=withCast(map,actor);P=nextProjector;rawRoom=art;activeRoom=slug;
  furniturePlates=fixturesLoaded;furniture=null;
  if(scaleProfiles[slug]){
   if(!furnitureStates.has(slug))furnitureStates.set(slug,createScaleSettings(slug));
   furniture=furnitureStates.get(slug);document.body.dataset.furniture=fixtureMask(furniture);
  }else delete document.body.dataset.furniture;
  updateScalePanel(slug,furniturePlates,furniture);
  crowd=null;delete document.body.dataset.townfolk;delete document.body.dataset.folkViews;
  if(townfolk[slug]){
   if(!crowds.has(slug)){
    const scale=walkCameraFor(slug).zoom;
    const measured=([cx,cy])=>{
     const [u,v]=nextProjector.screen((cx+.5)/map.cols,(cy+.5)/map.rows);
     return [u*W*scale,v*H*scale];
    };
    crowds.set(slug,createCrowd(m,slug,{point:measured}));
   }
   crowd=crowds.get(slug);ensureParts();
  }
  talkButton.hidden=!actor;talkButton.disabled=false;
  if(actor){talkButton.textContent=actor.name+'と話す';document.body.dataset.npc=actor.id;}else delete document.body.dataset.npc;
  chooseLayers();
  const arrival=m.spots.find(s=>s.id===arrive)?.at;
  const pos=positions.get(positionKey(slug));cell=arrival&&walkable(m,...arrival)?arrival:!fresh&&pos&&walkable(m,...pos)?pos:m.spawn;
  const lab=LAB_MODES[slug];overview=false;resetView(slug);
  document.body.dataset.lab=String(Boolean(lab));document.body.dataset.side=String(isSide(slug));testCard.hidden=!lab;
  if(lab){$('#test-mode').textContent=lab.code+' · '+lab.label;$('#test-note').textContent=lab.hint;}
  face=isSide(slug)?'right':'down';waterPulses=[];walkTick=0;heroMotion.reset();propWasAnimating=false;delete document.body.dataset.prop;delete document.body.dataset.facility;
  mountSpots();
  const landmark=m.spots.find(s=>same(s.at,cell));
  if(landmark)describe(landmark);else finished();
  action.hidden=!m.water.length;tapButton.hidden=!nearTap();$('#map-download').href=wanted.map;
  picker.setActive(slug);
  people.setRoom(slug);
  delete document.body.dataset.neighborhoodEvent;
  if(slug==='bus'&&!riding)document.body.dataset.bus=busRequested?'requested':'aboard';
  if(slug!=='bus'&&document.body.dataset.bus!=='alighting')delete document.body.dataset.bus;
  document.body.dataset.room=slug;document.body.dataset.outfit=outfitFor(slug);
  document.body.dataset.cell=cell.join(',');
  document.body.dataset.moving='false';delete document.body.dataset.destination;delete document.body.dataset.touched;
  document.body.dataset.ready='true';
  const u=new URL(location.href);if(slug==='town')u.searchParams.delete('room');else u.searchParams.set('room',slug);
  if(slug==='bus')u.searchParams.set('bound',busBound);else u.searchParams.delete('bound');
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
  [visitor,casualVisitor,topVisitor]=await Promise.all([image('./art/visitor.webp'),image('./art/visitor-casual.webp').catch(()=>null),image('./art/hero-top.webp').catch(()=>null)]);
  bind();$('#test-reset').addEventListener('click',()=>{
   if(!LAB_MODES[activeRoom]||loading)return;held.clear();queue=[];segment=null;destination=null;spotTarget=null;talkTarget=null;waterPulses=[];closeChat();
   cell=m.spawn;face=isSide(activeRoom)?'right':'down';heroMotion.reset();resetView(activeRoom);finished();needsPaint=true;
  });for(const b of roomButtons)b.disabled=false;
  ambientButton.disabled=false;
  for(const b of timeButtons)b.disabled=false;
  setTone(tone);updateSeason();
  await switchRoom(new URL(location.href).searchParams.get('room'));
  requestAnimationFrame(frame);
 }catch(e){$('#loading').textContent='湯客を読み込めません。ページを再読み込みしてください。';document.body.dataset.ready='error';console.error(e);}
})();
