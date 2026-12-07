import {bathCanCross,bathLanding,isBathCollisionRoom} from './bath-collision.js';
import {mountThresholdScene,passagePose,thresholdStyle} from './threshold-scene.js';
import './threshold-scene.css';
import {mountStrollMusic} from './stroll-music.js';
import {mountInspectBubble} from './inspect-bubble.js';
import './inspect-bubble.css';
import './examine-marker.css';
import './narrative.css';
import {inspectableAt,overheadAnchor,markerPosition,mountExamineMarker} from './examine-marker.js';
import {walkPortal} from './walk-portals.js';
import {blenderRooms} from './blender-art.js';
import {paintSteam} from './steam.js';
import {seatsFor,seatAt,paintSeat,preloadSeats,sitFoot,propsFor,paintPropSprite} from './seats.js';
import {packKey,drawPack,preloadPack} from './hero-pack.js';
import {wornIn,enterRoom,wardrobeAt,wardrobeLabel,toggleWardrobe} from './wardrobe.js';
import {hasSlidingDoor,slideDoor,paintDoors,doorMoving,clearDoors,preloadDoors} from './sliding-doors.js';
import {mountDialogueArt} from './dialogue-art.js';
import './dialogue-art.css';
import {createLostStory,beats as lostBeats} from './lost-and-found.js';
import './lost-and-found.css';
import {mountPhoneMode} from './phone-mode.js';
import {stageFrame,stageToWorld} from './portrait-stage.js';
import './phone-mode.css';
import {busStopAnchor,busStopHit,changingTagAnchor,composeFurniture,createScaleSettings,entryBellAnchor,fixtureMask,hallwayCurtainHit,hallwayPostcardAnchor,loungeTeaAnchor,mallBookAnchor,mountScaleCheck,officePhoneAnchor,officePhoneHit,reuseRadioAnchor,scaleProfiles,townVendAnchor} from './furniture-scale.js';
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
import {createHomeLife,homeActionLabel,useHomeSpot} from './home-life.js';
import {createGameState} from './engine/game-state.js';
import {ITEMS} from './engine/items.js';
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
import {projector,deltas,walkable,canTraverse,route,nearWalkable} from './space.js';
import {STEP_MS,carryOver,pickHeldDirection} from './walk-input.js';
import {rooms} from './rooms.js';
import {createWalkControls,keyDirection} from './walk-controls.js';
import {bathTapTarget} from './tap-target.js';
const $=s=>document.querySelector(s),canvas=$('#view'),g=canvas.getContext('2d');
// The single game save (flags, money, inventory). UI reads and changes it only
// through this object; see docs/engine-contract.md.
const gameState=createGameState({storage:(()=>{try{return window.localStorage;}catch{return null;}})()});
const homeLife=createHomeLife(gameState);
// With ?debug in the URL, the console and the debug menu can reach the engine.
// The wallet text follows the state at once, whoever changed it (shop, talk, debug menu).
gameState.subscribe(change=>{if(change.type==='wallet'||change.type==='load'||change.type==='reset')queueMicrotask(refreshHome);});
if(new URLSearchParams(location.search).has('debug'))window.konetsuchi=Object.freeze({state:gameState,items:ITEMS});
const homeWallet=$('#home-wallet');
const music=mountStrollMusic($('#bgm-toggle')),inspection=mountInspectBubble($('#stage')),inspectButton=$('#inspect-action');
const showExamineMarker=mountExamineMarker($('#stage'),()=>examine(true));
const status=$('#current'),note=$('#spot-note'),action=$('#interact'),live=$('#action-note');
const buttons=new Map(),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const threshold=mountThresholdScene($('#stage'),{reduced:()=>reduce.matches});
let thresholdHero=null;
const W=1440,H=811;canvas.width=W;canvas.height=H;canvas.style.aspectRatio=W+'/'+H;
const camera=createLabCamera(W,H),testCard=$('#test-card');
const overviewButton=$('#overview-toggle');
let overview=false;
mountControlPresets($('#control-presets'),{body:document.body});
const same=(a,b)=>a?.[0]===b?.[0]&&a?.[1]===b?.[1], lerp=(a,b,q)=>a+(b-a)*q;
const heroMotion=createVisitorMotion(),propState=createPropState(),propButton=$('#prop-toggle'),wardrobeButton=$('#wardrobe');
const funState=createFacilityState(),funButton=$('#facility-use'),journey=$('#bus-journey'),busButton=$('#bus-board');
const stationCard=$('#station-card'),busStrip=$('#bus-strip');let riding=false;
const initialBound=new URL(location.href).searchParams.get('bound');let busBound=initialBound==='town'?'town':'station',busRequested=false;
const arrivalLabel=()=>busBound==='town'?'湯屋前':'こね土中央駅';
const roadState=createRoadside(),roadButton=$('#road-use'),timeTable=$('#bus-card'),busRows=$('#bus-rows');
const marketState=createMarketState(),basketPanel=$('#basket-panel'),basketText=$('#basket-text'),marketButton=$('#market-use'),doorButton=$('#door-use');
const gestureButtons=[...document.querySelectorAll('[data-gesture]')];
let propWasAnimating=false;
let m,P,room,visitor,casualVisitor,tealVisitor,topVisitor,cell,face='down',segment=null,queue=[],destination=null,spotTarget=null,walkTick=0,last=0,waterPulses=[];
const picker=mountAreaPicker($('#area-picker'),{activeRoom:'town',disabled:true,availableRooms:Object.keys(rooms),onRoom(slug){if(goShortcut(slug)!==false)phone.closeShortcuts();}});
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
const dialogueArt=mountDialogueArt({doc:document,chat,img:$('#cast-portrait'),toggle:$('#portrait-swap')});
const questButton=$('#cast-quest'),questCue=$('#cast-cue'),journalHost=$('#errand-book'),questProp=$('#errand-prop');
let journalStorage;try{journalStorage=localStorage;}catch{}
const errands=createErrands(journalStorage),updateJournal=mountErrandJournal(journalHost,errands,guideErrand);
const people=mountPeople($('#people'),{cast,roaming:townfolk,areas:AREA_GROUPS,go:goShortcut,storage:journalStorage,
 paintPortraits(entries){ensureParts().then(art=>{
  if(!art)return;
  for(const {canvas,look} of entries){
   const portrait=canvas.getContext('2d');if(!portrait)continue;
   drawTownfolk(portrait,art,look,{x:80,y:214,size:220});canvas.hidden=false;
  }
 });}
});
$('#people-open').addEventListener('click',()=>{
 const host=$('#people');host.open=true;
 const summary=host.querySelector('summary');
 summary.focus({preventScroll:true});summary.scrollIntoView({block:'start'});
});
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
function revealStageDialogue(){
 if(document.body.dataset.phoneMode==='on')$('#stage').scrollIntoView({block:'nearest',inline:'nearest'});
}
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
 closeChat();inspection.close();folkChatId=p.bio.id;people.meet(p.bio.id);
 $('#folk-name').textContent=p.bio.name;
 $('#folk-line').textContent=tone==='night'?p.bio.nightLine:p.bio.line;
 folkChat.hidden=false;revealStageDialogue();gestureLabel(folkGesture,p.bio.id);playGesture(p.bio.id);refreshFolk();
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
   if(atPassage())switchRoom(room,{arrive:arrivingAt(room,activeRoom),fresh:true,walkThrough:true});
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
const lost=createLostStory(journalStorage);
const lostTell=$('#lost-tell'),lostAnswer=$('#lost-answer');
function renderLost(){
 const current=lost.beat,done=!current;
 $('#lost-count').textContent=done?'短編クリア':'忘れもの '+(lost.step+1)+' / '+lostBeats.length;
 $('#lost-goal').textContent=done?'青い手袋は、ちゃんと持ち主のもとへ。':current.name;
 $('#lost-guide').hidden=done;
 $('#lost-hint').textContent=current?.hint??'';
 $('#lost-restart').hidden=!done;
 document.body.dataset.lostStep=String(lost.step);
}
function syncLostConversation(who){
 const beat=lost.beat;
 lostAnswer.hidden=true;
 lostTell.hidden=!(beat&&who?.id===beat.actor&&activeRoom===beat.room);
 if(!lostTell.hidden)lostTell.textContent=beat.button;
}
function lostContext(){
 if(chat.hidden||loading||riding||segment||!actor||!beside(actor,cell)||document.body.dataset.speaker!==actor.id)return null;
 return {room:activeRoom,actor:actor.id};
}
function commitLost(answer){
 const ctx=lostContext();if(!ctx)return;
 const result=lost.advance({...ctx,answer});
 if(!result.line)return;
 $('#cast-line').textContent=result.line;
 if(result.changed){
  renderLost();syncLostConversation(actor);dialogueArt.expression();
  $('#cast-close').focus({preventScroll:true});
  if(result.done)heroMotion.trigger('cheer');
  needsPaint=true;
 }
}
lostTell.addEventListener('click',()=>{
 if(!lostContext()||lostTell.hidden)return;
 if(lost.beat?.id==='return'){
  lostTell.hidden=true;lostAnswer.hidden=false;
  $('#cast-line').textContent='「青い手袋ですか。見せてもらえるかな。親指のところ、何色の糸で繕ってあった？」';
  lostAnswer.querySelector('button').focus({preventScroll:true});
 }else commitLost();
});
for(const b of lostAnswer.querySelectorAll('button'))b.addEventListener('click',()=>commitLost(b.dataset.mittenAnswer));
$('#lost-restart').addEventListener('click',()=>{lost.reset();renderLost();syncLostConversation(chat.hidden?null:actor);});
renderLost();
function closeChat(){
 if(!chat.hidden){chat.hidden=true;delete document.body.dataset.speaker;}
}
function speak(who){
 if(!who||!actor||who.id!==actor.id)return;
 closeFolk();inspection.close();
 people.meet(who.id);
 $('#cast-name').textContent=who.name;$('#cast-line').textContent=currentCastLine(who);dialogueArt.speak(who.id,actorImage.currentSrc||actorImage.src);
 greetingAt=ambientClock/1000;needsPaint=true;
 questCue.hidden=true;
 const q=errands.nextAt({room:activeRoom,actor:who.id});
 questButton.hidden=!q;if(q)questButton.textContent=q.next.button;
 chat.hidden=false;document.body.dataset.speaker=who.id;syncLostConversation(who);revealStageDialogue();gestureLabel(castGesture,who.id);playGesture(who.id);
}
function talkTo(){
 if(loading||!actor||!actorImage)return;
 if(!segment&&beside(actor,cell)&&cell[0]!==actor.at[0]){speak(actor);return;}
 const target=findApproach(m,pathFrom(),actor);
 if(target)choose(target,null,actor);
}
talkButton.addEventListener('click',talkTo);
$('#cast-close').addEventListener('click',()=>closeChat());

const phone=mountPhoneMode({doc:document,win:window,onChange(){needsPaint=true;},available(id){
 if(id==='game')return !!m&&!loading&&!riding&&!segment&&!queue.length;
 if(id==='cast')return chat.hidden&&!!actor&&beside(actor,cell);
 return true;
}});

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
   grove:activeRoom==='outdoor'&&!blenderRooms.has('outdoor')?prepareGrove(plate,W,H,rawRoom):null
  });
 }
 const layers=renderCache.get(key);
 room=layers.plate;ambientLayer=layers.ambient;surfaceLayer=layers.surface;groveLayer=layers.grove;busPanes=layers.panes;
}
function setTone(input){
 const match=input==='night'?'night':'day';
 const changed=tone!==match;tone=match;music.setTone(tone);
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
 reportInspection('ころん。柚子のまわりに、あたたかい湯の輪が広がる。','柚子湯');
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
 reportInspection(tapOn?'洗い場の蛇口から水が流れます。':'洗い場の蛇口の水を止めました。','洗い場');
});
document.body.dataset.tap='on';

let motionPreference;
try {motionPreference=localStorage.getItem(preferenceKey);} catch {}
let ambientMotion=motionPreference===null||motionPreference===undefined?!reduce.matches:motionPreference==='on';
let ambientClock=0,ambientEver=ambientMotion,ambientLayer=null,lastDraw=0,needsPaint=true;
phone.apply();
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
function seated(){return !segment&&!thresholdHero?seatAt(activeRoom,cell):null;}
function playerFoot(){
 const seat=seated();if(seat)return sitFoot(seat);
 const [x,y]=xy(cell);
 if(!segment)return [x,y];
 const [tx,ty]=xy(segment.to),q=Math.min(1,segment.t/STEP_MS);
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
 closeBus();closeChat();inspection.close();clearHeld();queue=path;destination=to;spotTarget=spot;talkTarget=speaker;
 if(!path.length&&!segment){finished();return;}
 document.body.dataset.moving='true';document.body.dataset.destination=to.join(',');
}
function start(next){
 closeFolk();
 if(!canTraverse(m,cell,next))return;
 inspection.close();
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
 if(canTraverse(m,cell,next))start(next);
 else if(isBathCollisionRoom(activeRoom))automaticCrossing(dir);
}
const motionNames={dab:'タオルで頬を拭いた。',cheer:'思わず両手をあげた。',skip:'ぽん、と小さく跳ねた。',wave:'小さく手を振った。',bow:'ぺこりとおじぎした。',stretch:'うーんと背伸びをした。'};
function gesture(id){
 if(!m||loading||riding||(id==='dab'&&outfitFor(activeRoom)==='casual')||!heroMotion.trigger(id))return;
 needsPaint=true;live.textContent=motionNames[id];
}
const doorTitles={home:'自宅へ帰る','mall-food':'駅前モールに入る','mall-style':'2階へ上がる','mall-books':'3階へ上がる',entry:'銭湯に入る',market:'スーパーに入る',town:'県道へ戻る',changing:'のれんをくぐる',lanes:'裏通りへ進む',pachinko:'パチンコ店に入る',reuse:'リユース店に入る',office:'古いビルに入る'};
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
 switchRoom(spot.room,{arrive:arrivingAt(spot.room,activeRoom),fresh:true,walkThrough:true});
}
function automaticCrossing(direction=face,force=false){
 if(talkTarget||queue.length||riding||loading)return false;
 const spot=m.spots.find(s=>same(s.at,cell)&&walkPortal(activeRoom,s,rooms));
 const portal=spot&&walkPortal(activeRoom,spot,rooms);
 const intended=force||!!spotTarget&&spotTarget.id===spot?.id&&same(spotTarget.at,cell);
 if(!portal||!bathCanCross(activeRoom,spot.id,direction,intended))return false;
 switchRoom(portal.to,{arrive:portal.arrive,fresh:true,walkThrough:true});
 return true;
}
function warmNearbyDoor(){
 const options=m.spots.filter(s=>Math.abs(s.at[0]-cell[0])+Math.abs(s.at[1]-cell[1])<=2);
 const next=options.map(s=>walkPortal(activeRoom,s,rooms)?.to).find(to=>to&&!cache.has(to));
 if(next)getRoom(next).catch(()=>{});
}
function nearbyInspection(){
 if(loading||riding||segment||queue.length||!cell||!m||!chat.hidden||!folkChat.hidden)return null;
 return inspectableAt(m,cell,passageThreshold(activeRoom));
}
function reportInspection(text,title){
 closeChat();closeFolk();
 note.textContent=text;live.textContent=text;
 inspection.show(text,{title:title||undefined});
}
function examine(fromMarker=false){
 const spot=nearbyInspection();
 if(!spot)return;
 const result=useHomeSpot(activeRoom,spot,homeLife,tone);
 if(result?.tone)setTone(result.tone);
 if(result){refreshHome();needsPaint=true;}
 if(fromMarker===true)(document.body.dataset.phoneMode==='on'?$('#phone-use'):inspectButton).focus({preventScroll:true});
 reportInspection(result?.message??spot.note,spot.label);
 if(fromMarker===true)$('#inspect-bubble button').focus({preventScroll:true});
 showExamineMarker(null);
}
inspectButton.addEventListener('click',examine);
function marketAt(){return !loading&&!segment&&m?marketAction(m,cell,marketState):null;}
function useMarket(){
 const result=applyMarketAction(marketState,marketAt());
 if(!result.changed)return;
 reportInspection(result.message,'買いものかご');needsPaint=true;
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
 selectRide(to);closeBus();closeChat();clearHeld();queue=[];destination=null;spotTarget=null;talkTarget=null;riding=true;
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
 await switchRoom(to,{fresh:true,arrive:arrivingAt(to,'bus'),walkThrough:true});
 if(activeRoom===to){document.body.dataset.bus='arrived';live.textContent=label+'に着いた。';}
}
function funAt(){return !riding&&!loading&&!segment&&facilityAt(m,cell);}
function useFun(){
 const p=funAt();let text=useFacility(funState,p,performance.now());if(!text)return;
 if(activeRoom==='bus'&&p.place.id==='stop-button'){if(!busRequested)chimeProp({id:'bell'});busRequested=true;document.body.dataset.bus='requested';text='ピンポン。次は、'+arrivalLabel()+'。降り口へどうぞ。';}
 if(p.id!=='station')reportInspection(text,p.label);else {note.textContent=text;live.textContent=text;}
 needsPaint=true;document.body.dataset.facility=p.id;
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
 }else{reportInspection(text,p?.label??'自動販売機');heroMotion.trigger('cheer');document.body.dataset.road='vending';}
}
function refreshHome(){
 homeWallet.hidden=activeRoom!=='home';
 if(!homeWallet.hidden){const text='財布　'+homeLife.yen.toLocaleString('ja-JP')+' 円';if(homeWallet.textContent!==text)homeWallet.textContent=text;}
 document.body.dataset.coat=outfitFor(activeRoom)==='casual'?homeLife.coat:'bathwear';
}
function refreshExtras(){
 refreshFolk();
 const found=nearbyInspection();inspectButton.hidden=!found;
 if(found){const label=homeActionLabel(activeRoom,found,homeLife)??'しらべる';if(inspectButton.textContent!==label)inspectButton.textContent=label;}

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
 reportInspection(text,e.label);needsPaint=true;
 document.body.dataset.neighborhoodEvent=e.id??activeRoom;
});
function propAt(){return !loading&&!segment&&nearProp(activeRoom,cell,m);}
function useProp(){
 const p=propAt();if(!p)return;
 const text=activateProp(propState,p,performance.now());
 if(!text)return;
 chimeProp(p);
 reportInspection(text,propLabel(propState,p));
 document.body.dataset.prop=p.id;needsPaint=true;
}
function wardrobeHere(){return !loading&&!segment&&wardrobeAt(activeRoom,cell,m);}
function useWardrobe(){
 if(!wardrobeHere())return;
 const text=toggleWardrobe();
 reportInspection(text,'着替え');heroMotion.reset();needsPaint=true;
}
function refreshProps(){
 const w=!!wardrobeHere();wardrobeButton.hidden=!w;
 if(w&&wardrobeButton.textContent!==wardrobeLabel())wardrobeButton.textContent=wardrobeLabel();
 const p=propAt(),candidate=PROPS[activeRoom];
 propButton.hidden=!candidate;propButton.disabled=!p;
 const name=propLabel(propState,p??candidate);
 if(propButton.textContent!==name)propButton.textContent=name;
 for(const b of gestureButtons){
  const id=b.dataset.gesture;
  b.hidden=id==='dab'?(outfitFor(activeRoom)==='casual'||isTop(activeRoom)):isTop(activeRoom)&&id!=='skip';
  b.disabled=reduce.matches||((!!segment||queue.length>0)&&id!=='skip');
 }
}

function touchWater(){
 const w=waterAt();if(!w)return;
 waterPulses.push({id:w.id,at:performance.now()});heroMotion.trigger('cheer');
 document.body.dataset.touched=w.id;
 reportInspection('湯面に、輪がひとつ、ふたつ。','湯面');
}
function clean(){clearHeld();}
// A key or pad press that lands mid-step is kept and walked once the tile ends.
const controls=createWalkControls({moving:()=>Boolean(segment)});
function clearHeld(){controls.clear();}
function press(id,dir){if(controls.press(id,dir))step(dir);}
function walkHeld(dirs){
 const pick=pickHeldDirection(m,cell,dirs,d=>!isSide(activeRoom)||d==='left'||d==='right');
 if(!pick)return false;
 if(pick.slide&&isBathCollisionRoom(activeRoom)){
  const want=dirs.at(-1);face=want;
  if(automaticCrossing(want))return true;
 }
 step(pick.dir);return true;
}
function mountSpots(){
 buttons.clear();$('#spots').replaceChildren();
 for(const spot of m.spots){
  const b=document.createElement('button');b.type='button';b.dataset.spot=spot.id;b.textContent=spot.label;
  b.addEventListener('click',()=>{if(isBathCollisionRoom(activeRoom)&&same(spot.at,cell)&&automaticCrossing(face,true))return;choose(spot.at,spot);});$('#spots').append(b);buttons.set(spot.id,b);
 }
}
function bind(){

 for(const b of timeButtons)b.addEventListener('click',()=>setTone(b.dataset.time));
 action.addEventListener('click',touchWater);
 propButton.addEventListener('click',useProp);wardrobeButton.addEventListener('click',useWardrobe);
 doorButton.addEventListener('click',goDoor);marketButton.addEventListener('click',useMarket);roadButton.addEventListener('click',useRoad);
 $('#bus-close').addEventListener('click',()=>{closeBus();if(!roadButton.hidden)roadButton.focus({preventScroll:true});});
 busButton.addEventListener('click',()=>ride('station'));funButton.addEventListener('click',useFun);
 $('#station-close').addEventListener('click',()=>{closeBus();if(!funButton.hidden)funButton.focus({preventScroll:true});});
 for(const b of gestureButtons)b.addEventListener('click',()=>gesture(b.dataset.gesture));
 window.addEventListener('keydown',e=>{
  if(riding||loading||!m||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLButtonElement&&e.key===' ')return;
  const k=e.key,dir=keyDirection(k);
  if(k==='Escape'){if(!timeTable.hidden||!stationCard.hidden)closeBus();else inspection.close();return;}
  if(k.toLowerCase()==='e'&&!e.repeat){if(doorAt())goDoor();else if(roadAt())useRoad();else if(funAt())useFun();else if(marketAt())useMarket();else if(propAt())useProp();else if(waterAt())touchWater();else examine();return;}
  if(!dir||(isSide(activeRoom)&&dir!=='left'&&dir!=='right'))return;e.preventDefault();
  press(e.code,dir);
 });
 window.addEventListener('keyup',e=>controls.release(e.code));
 window.addEventListener('blur',clean);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clean();});
 for(const b of document.querySelectorAll('[data-dir]')){
  const dir=b.dataset.dir;
  b.addEventListener('pointerdown',e=>{if(e.button>0||loading||!m)return;e.preventDefault();b.setPointerCapture(e.pointerId);press('p'+e.pointerId,dir);});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>controls.release('p'+e.pointerId));
  b.addEventListener('click',e=>{if(e.detail===0&&!segment)step(dir);});
 }
 let down=null;
 canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,activeRoom,e.pointerId];});
 canvas.addEventListener('pointercancel',()=>{down=null;});
 canvas.addEventListener('pointerup',e=>{
  if(riding||loading||!P){down=null;return;}
  if(!down||down[2]!==activeRoom||down[3]!==e.pointerId||Math.hypot(e.clientX-down[0],e.clientY-down[1])>(e.pointerType==='touch'?18:11)){down=null;return;}down=null;
  const box=canvas.getBoundingClientRect();
  const pointer=stageToWorld(currentStage(),(e.clientX-box.left)*canvas.width/box.width,(e.clientY-box.top)*canvas.height/box.height);
  if(!pointer)return;
  const [px,py]=pointer;
  if(actor&&actorImage){
   const [ax,ay]=xy(actor.at);
   if(hitsNpc(px-ax,py-ay,actorGeometry(actor))){talkTo();return;}
  }
  if(isBathCollisionRoom(activeRoom)){
   const tap=bathTapTarget({map:m,room:activeRoom,rooms,floor:P.floor,cell,x:px/W,y:py/H});
   if(tap?.cross)automaticCrossing(face,true);
   else if(tap)choose(tap.to,tap.spot);
   return;
  }
  const adjusted=activeRoom==='hallway'&&!!(furniture?.thresholds&&furniturePlates?.thresholds);
  const gate=m.spots.find(s=>{const hit=activeRoom==='office'?officePhoneHit(s,!!(furniture?.phoneDesk&&furniturePlates?.phoneDesk)):activeRoom==='bus'?busStopHit(s,!!(furniture?.stopControl&&furniturePlates?.stopControl)):hallwayCurtainHit(s,adjusted);return hit&&px/W>=hit[0]&&py/H>=hit[1]&&px/W<=hit[2]&&py/H<=hit[3];});
  if(gate){if(doorAt()===gate)goDoor();else if(funAt()?.place===gate&&same(gate.at,cell))useFun();else if(activeRoom==='home'&&nearbyInspection()===gate)examine();else choose(gate.at,gate);return;}
  const [u,v]=P.floor(px/W,(isSide(activeRoom)?xy(cell)[1]:py)/H);
  if(u<-.025||u>1.025||v<-.03||v>1.04)return;
  const to=activeRoom==='home'?bathFloorTarget(m,u,v):nearWalkable(m,pathFrom(),u*m.cols,v*m.rows);
  if(to)choose(to,m.spots.find(s=>same(s.at,to))??null);
 });
}
function paintHomeLane(){
 const spot=m.spots.find(s=>s.id==='home-lane');
 if(!spot)return;
 const [x,y]=xy(spot.at),dark=tone==='night';
 g.save();g.translate(x,y);
 g.fillStyle='#231c2055';ellipse(0,3,37,8);g.fill();
 g.fillStyle=dark?'#444c38':'#666847';g.fillRect(-22,-28,5,31);g.fillRect(17,-28,5,31);
 g.fillStyle=dark?'#3e5145':'#63775a';g.strokeStyle=dark?'#9baca0':'#d8cfab';g.lineWidth=1.8;
 g.beginPath();g.roundRect(-42,-51,84,28,5);g.fill();g.stroke();
 g.fillStyle='#fff1d7';g.font='bold 15px sans-serif';g.textAlign='center';g.fillText('住宅 ↓',0,-32);
 g.restore();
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
  const bath=sceneFor(activeRoom)==='bath'&&!blenderRooms.has(activeRoom); // painted-plate constants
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
 if(!seated()){ // no floor shadow while sitting on a stool
 const shadow=g.createRadialGradient(px,py+1,1,px,py+2,30+depth*9);
  shadow.addColorStop(0,'rgba(62,39,31,.5)');shadow.addColorStop(1,'rgba(65,44,36,0)');
  g.fillStyle=shadow;ellipse(px,py+2,31+depth*9,9+depth*3);g.fill();
 }
 const pose=thresholdHero?.pose??heroMotion.pose();
 if(document.body.dataset.gesture!==pose.state)document.body.dataset.gesture=pose.state;
 const seat=seated();
 if((document.body.dataset.seated??'')!==(seat?.id??''))seat?document.body.dataset.seated=seat.id:delete document.body.dataset.seated;
 const opts={x:px,y:py,size,face:seat?.face??face,night:tone==='night'};
 const worn=wornIn(activeRoom,outfitFor(activeRoom)==='casual'&&casualVisitor?'casual':'work');
 if(document.body.dataset.worn!==worn)document.body.dataset.worn=worn;
 const key=packKey(worn,pose,opts.face,{seated:!!seat});
 if(!(key&&drawPack(g,key,{...opts,pose}))){ // pack frames (sitting, towel) fall back to the atlas while loading
  if(worn!=='casual')drawVisitorPose(g,visitor,pose,opts);else drawCasual(g,(homeLife.coat==='teal'&&tealVisitor)||casualVisitor,pose,opts);
 }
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
 if(sceneFor(activeRoom)!=='bath'||blenderRooms.has(activeRoom)){ // Blender rooms ship their own occluders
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
function currentStage(){
 return stageFrame(camera.current,{worldWidth:W,worldHeight:H,portrait:document.body.dataset.phoneMode==='on',
  centered:document.body.dataset.camera==='center'&&!LAB_MODES[activeRoom],foot:playerFoot()});
}
function updateInspectMarker(){
 const spot=inspection.isOpen()?null:nearbyInspection();
 if(!spot||doorAt()){showExamineMarker(null);return;}
 const c=currentStage(),depth=cell[1]/Math.max(1,m.rows-1);
 const anchor=overheadAnchor(playerFoot(),{size:inGameAtlasSize(depth),zoom:c.zoom,lift:heroMotion.pose().lift,top:isTop(activeRoom)&&!!topVisitor});
 showExamineMarker(spot,homeActionLabel(activeRoom,spot,homeLife)??'しらべる',markerPosition(c,anchor));
}
function render(ms){
 const c=currentStage();
 if(canvas.width!==c.width||canvas.height!==c.height){
  canvas.width=c.width;canvas.height=c.height;canvas.style.aspectRatio=c.width+'/'+c.height;
 }
 g.save();
 if(c.top||c.left){
  g.fillStyle=tone==='night'?'#211e28':'#362923';g.fillRect(0,0,c.width,c.height);
  g.beginPath();g.rect(c.left,c.top,c.viewW,c.viewH);g.clip();
 }
 g.translate(c.left,c.top);g.scale(c.zoom,c.zoom);g.translate(-c.x,-c.y);
 g.drawImage(room,0,0,W,H);
 paintDoors(g,activeRoom);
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
 paintProps(g,propState,activeRoom,W,H,ms,{night:tone==='night',reduced:reduce.matches,plate:room,bellAnchor,tagAnchor:activeRoom==='changing'?changingTagAnchor(!!(furniture?.basketRack&&furniturePlates?.basketRack)):null,teaAnchor:activeRoom==='lounge'?loungeTeaAnchor(!!(furniture?.teaStand&&furniturePlates?.teaStand)):null});
 if(activeRoom==='town'){paintBusSign(g,tone==='night');paintVendor(g,roadState,townVendAnchor(furniture?.vendor,m.spots.find(s=>s.id==='vending')?.fixture),ms,{reduced:reduce.matches});}
 paintFacility(g,funState,m,ms,reduce.matches,activeRoom==='reuse'?reuseRadioAnchor(furniture?.radio):activeRoom==='office'?officePhoneAnchor(furniture?.phoneDesk):activeRoom==='mall-books'?mallBookAnchor(furniture?.bookTable):activeRoom==='bus'?busStopAnchor(furniture?.stopControl):null);
 waterFX(ms);
 paintFlow(g,sceneFor(activeRoom),m,W,H,ambientClock/1000,tapOn);
 if(season)paintYuzuSeason(g,activeRoom,m,W,H,{t,night:tone==='night',motion:ambientMotion&&!reduce.matches,counts:yuzuCounts});
 paintNeighborhoodEvents(g,events,m,ms,{night:tone==='night',reduced:reduce.matches||!ambientMotion,
  postcardAnchor:hallwayPostcardAnchor(activeRoom==='hallway'&&!!(furniture?.postcards&&furniturePlates?.postcards))});
 if(activeRoom==='lanes')paintHomeLane();
 paintErrandFind();
 const [baseX,baseY]=playerFoot();
 const x=baseX+(thresholdHero?.x??0),y=baseY+(thresholdHero?.y??0);
 let z=cell[1]/Math.max(1,m.rows-1);
 if(segment){
  const q=Math.min(1,segment.t/STEP_MS);
  z=lerp(z,segment.to[1]/Math.max(1,m.rows-1),q);
 }
 if(destination&&segment){
  const [tx,ty]=xy(destination);
  g.strokeStyle='rgba(251,231,179,.8)';g.lineWidth=1.8;ellipse(tx,ty,12,5);g.stroke();
 }
 const painters=[];
 if(actor&&actorImage)painters.push([xy(actor.at)[1],()=>drawNpc(actor,actorImage,ms)]);
 const seatNow=seated();
 for(const s of seatsFor(activeRoom))painters.push([s.foot[1]-.5,()=>paintSeat(g,activeRoom,s)]);
 for(const s of propsFor(activeRoom))painters.push([s.foot[1]-.5,()=>paintPropSprite(g,activeRoom,s)]);
 painters.push([seatNow?Math.max(y,seatNow.foot[1]):y,()=>person(x,y,z,ms)]);
 if(crowd&&folkArt)for(const guest of crowd.people){
  const [gx,gy]=folkFoot(guest);painters.push([gy,()=>paintFolk(guest,gx,gy,ms)]);
 }
 painters.sort((a,b)=>a[0]-b[0]);for(const [,draw] of painters)draw();
 foreground(painters.at(-1)[0]);
 if(blenderRooms.has(activeRoom))paintSteam(g,activeRoom,m,W,H,ambientClock/1000,{night:tone==='night',still:!ambientMotion||reduce.matches});
 g.restore();
}
function frame(ms){
 if(!m||loading){last=ms;requestAnimationFrame(frame);return;}
 const dt=last?Math.min(54,ms-last):0;last=ms;
 if(ambientMotion)ambientClock+=dt;
 const didMove=Boolean(segment);let over=0;
 if(segment){
  segment.t+=dt;walkTick+=dt;
  if(segment.t>=STEP_MS){
   over=carryOver(segment.t);
   cell=segment.to;segment=null;document.body.dataset.cell=cell.join(',');
   if(automaticCrossing()){requestAnimationFrame(frame);return;}
   warmNearbyDoor();
   if(!queue.length&&!controls.active)finished();
  }
 }
 if(!segment){
  const input=controls.next();
  if(input?.tap)step(input.tap);
  else if(input?.held&&walkHeld(input.held)){/* a held key or pad keeps walking */}
  else if(queue.length)start(queue.shift());
  else if(document.body.dataset.moving==='true')finished();
  if(segment&&over)segment.t=over;
 }
 const crowdMoving=folkArt&&tickCrowd(crowd,dt,{tone,avoid:[cell,segment?.to],paused:reduce.matches||!ambientMotion,chatId:folkChatId,now:ambientClock/1000});
 if(crowd){const trace=crowd.people.map(p=>p.bio.id+':'+p.cell.join(',')+(p.walk?'*':'')).join('|');if(document.body.dataset.townfolk!==trace)document.body.dataset.townfolk=trace;const profiles=crowd.people.map(p=>p.bio.id+':'+folkView(p.facing)).join('|');if(document.body.dataset.folkViews!==profiles)document.body.dataset.folkViews=profiles;}
 heroMotion.update(dt,{moving:Boolean(segment),reduced:reduce.matches,active:ambientMotion&&outfitFor(activeRoom)==='bathwear'});
 refreshProps();refreshExtras();action.disabled=!waterAt();tapButton.hidden=!nearTap();
 if(actor&&actorImage)talkButton.disabled=loading;
 phone.update();
 const cameraWasMoving=camera.moving;
 const cam=camera.update(...playerFoot(),dt,{reduced:reduce.matches,face});
 if(document.body.dataset.face!==face)document.body.dataset.face=face;
 const cameraKey=[cam.x.toFixed(2),cam.y.toFixed(2),cam.zoom].join(',');if(document.body.dataset.cameraView!==cameraKey)document.body.dataset.cameraView=cameraKey;
 updateInspectMarker();
 const isManual=!!manualGesture&&ms/1000-manualGesture.start<gestures[manualGesture.id].duration;
 if(manualGesture&&!isManual)manualGesture=null;
 const poseStatus=isManual?manualGesture.id:'';
 if(document.body.dataset.gestureReplay!==poseStatus)document.body.dataset.gestureReplay=poseStatus;
 const manualChanged=isManual||wasManualGesture;
 wasManualGesture=isManual;
 const propMoving=manualChanged||facilityMoving(funState,activeRoom,ms)||propsAnimating(propState,activeRoom,ms)||(ambientMotion&&!reduce.matches&&neighborhoodEventMoving(events,activeRoom,ms))||(activeRoom==='town'&&roadsideMoving(roadState,ms));
 if(needsPaint||doorMoving()||didMove||crowdMoving||segment||camera.moving||cameraWasMoving||waterPulses.length||heroMotion.animating||propMoving||propWasAnimating||(ambientMotion&&ms-lastDraw>=32)){
   render(ms);lastDraw=ms;needsPaint=false;
 }
 propWasAnimating=propMoving;requestAnimationFrame(frame);
}
function landingDirection(){
 const [x,y]=cell,cx=(m.cols-1)*.5,cy=(m.rows-1)*.5;
 return Object.entries(deltas)
  .filter(([,d])=>canTraverse(m,cell,[x+d[0],y+d[1]]))
  .sort(([,a],[,b])=>((b[0]-a[0])*(cx-x)/m.cols+(b[1]-a[1])*(cy-y)/m.rows))[0]?.[0]??'down';
}
function paintThreshold(phase,progress,dir){
 const [x,y]=cell,[dx,dy]=deltas[dir]??[0,1];
 const [px,py]=xy(cell),[tx,ty]=xy([x+dx,y+dy]);
 const span=Math.max(1,Math.hypot(tx-px,ty-py)),distance=Math.min(31,span*.58);
 const state=passagePose(phase,progress);
 thresholdHero={x:(tx-px)/span*distance*state.travel,y:(ty-py)/span*distance*state.travel,pose:state.pose};
 render(performance.now());
}
async function switchRoom(input,{arrive=null,fresh=false,walkThrough=false}={}){
 const slug=requested(input),wanted=rooms[slug];
 if(slug===activeRoom&&!loading)return;
 const ticket=++requestId;
 if(activeRoom&&!loading)positions.set(positionKey(activeRoom),[...cell]);
 loading=true;showExamineMarker(null);closeBus();closeChat();closeFolk();inspection.close();manualGesture=null;clearHeld();queue=[];segment=null;destination=null;spotTarget=null;talkTarget=null;
 const loader=$('#loading'),phoneOn=document.body.dataset.phoneMode==='on';
 const move=Boolean(activeRoom&&room&&!riding);
 const physical=move&&walkThrough&&!reduce.matches;
 const door=move&&walkThrough&&m?.spots.find(s=>same(s.at,cell)&&hasSlidingDoor(activeRoom,s.id));
 if(door){face='up';await slideDoor(activeRoom,door.id,{scene:sceneFor(activeRoom),tone,reduced:reduce.matches,onFrame:()=>render(performance.now())});if(ticket!==requestId)return;}
 const transition=move?threshold.transition(thresholdStyle(activeRoom,slug,walkThrough)):null;
 loader.hidden=Boolean(activeRoom);loader.textContent=wanted.label+'を準備中…';
 if(physical&&phoneOn&&window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});
 document.body.dataset.ready='loading';
 try{
  const [assets]=await Promise.all([getRoom(slug),transition?.out(physical?q=>paintThreshold('out',q,face):null)]);
  const [map,art,sprite,fixturesLoaded]=assets;
  if(ticket!==requestId)return;
  const nextProjector=projector(map.projection);
  actor=sprite?cast[sceneFor(slug)]??null:null;actorImage=sprite;greetingAt=-Infinity;
  m=withCast(map,actor);P=nextProjector;rawRoom=art;activeRoom=slug;clearDoors();preloadDoors(slug);preloadSeats(slug);enterRoom(slug);preloadPack('');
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
  const arrival=bathLanding(m,slug,arrive)??m.spots.find(s=>s.id===arrive)?.at;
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
  document.body.dataset.room=slug;document.body.dataset.outfit=outfitFor(slug);refreshHome();
  document.body.dataset.cell=cell.join(',');
  document.body.dataset.moving='false';delete document.body.dataset.destination;delete document.body.dataset.touched;
  const u=new URL(location.href);if(slug==='town')u.searchParams.delete('room');else u.searchParams.set('room',slug);
  if(slug==='bus')u.searchParams.set('bound',busBound);else u.searchParams.delete('bound');
  if(phoneOn&&u.hash==='#area-picker')u.hash='';
  history.replaceState(null,'',u);
  loader.hidden=true;
  if(phoneOn&&window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});
  if(move&&arrive&&hasSlidingDoor(slug,arrive))slideDoor(slug,arrive,{from:1,to:0,dur:420,scene:sceneFor(slug),tone,reduced:reduce.matches,onFrame:()=>{if(activeRoom===slug)render(performance.now());}});
  if(physical){face=landingDirection();paintThreshold('in',0,face);}
  else {thresholdHero=null;render(performance.now());}
  await transition?.in(physical?q=>paintThreshold('in',q,face):null);
  if(ticket!==requestId)return;
  thresholdHero=null;loading=false;document.body.dataset.ready='true';
  refreshProps();refreshExtras();render(performance.now());warmNearbyDoor();
 }catch(e){
  if(ticket!==requestId)return;
  thresholdHero=null;loading=false;document.body.dataset.ready=activeRoom?'true':'error';
  loader.hidden=false;loader.textContent=wanted.label+'を読み込めませんでした。別の部屋を選ぶか、もう一度お試しください。';
  console.error(e);
 }finally{transition?.cancel();}
}
(async()=>{
 try{
  [visitor,casualVisitor,tealVisitor,topVisitor]=await Promise.all([image('./art/visitor.webp'),image('./art/visitor-casual.webp').catch(()=>null),image('./art/visitor-casual-teal.webp').catch(()=>null),image('./art/hero-top.webp').catch(()=>null)]);
  bind();$('#test-reset').addEventListener('click',()=>{
   if(!LAB_MODES[activeRoom]||loading)return;clearHeld();queue=[];segment=null;destination=null;spotTarget=null;talkTarget=null;waterPulses=[];closeChat();
   cell=m.spawn;face=isSide(activeRoom)?'right':'down';heroMotion.reset();resetView(activeRoom);finished();needsPaint=true;
  });for(const b of roomButtons)b.disabled=false;
  ambientButton.disabled=false;
  for(const b of timeButtons)b.disabled=false;
  setTone(tone);updateSeason();
  await switchRoom(new URL(location.href).searchParams.get('room'));
  requestAnimationFrame(frame);
 }catch(e){$('#loading').textContent='湯客を読み込めません。ページを再読み込みしてください。';document.body.dataset.ready='error';console.error(e);}
})();
