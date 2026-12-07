import {centerHeroSize} from './lab-camera.js';
import {ROOM_ZOOM} from './walk-camera.js';

export const scaleRoom='mall-style';
export const fixtures=Object.freeze({
 shelf:Object.freeze({id:'scale-shelf',label:'小物棚',height:141,art:'./art/mall-scale-shelf.webp',copy:'棚板の高さと、上の段に手が届きそうかを見る。'}),
 door:Object.freeze({id:'scale-door',label:'試着室の扉',height:148,art:'./art/mall-scale-door.webp',copy:'扉枠の頭上の余白と、取っ手の高さを見る。'}),
});
export const scaleProfiles=Object.freeze({
 'mall-style':{title:'服屋の縮尺チェック',steps:fixtures},
 entry:{title:'玄関・番台の縮尺チェック',steps:{
  counter:{id:'counter',label:'番台のカウンター',art:'./art/entry-scale-counter.webp',copy:'主人公と番台さんの高さはそのまま。低くした天板と、呼び鈴までの距離を確認。'},
  doorway:{id:'noren',label:'のれんの入口',art:'./art/entry-scale-doorway.webp',copy:'通り抜ける場所は同じ。扉枠とのれん下の余白を確認。'},
  cubbies:{id:'shoe-shelf',label:'靴棚',art:'./art/entry-scale-cubbies.webp',copy:'履物を出し入れしやすい高さに収めた二段の棚。'}
 }},
 hallway:{title:'縁側廊下の縮尺チェック',steps:{
  thresholds:{id:'bath-door',label:'色違いののれん',art:'./art/hall-scale-thresholds.webp',copy:'4つの枠を低くし、布の下に頭が通る余白を残す。赤いのれんの前で見比べる。'},
  postcards:{id:'postcards',label:'絵はがき棚',art:'./art/hall-scale-postcards.webp',copy:'棚の上段を下げ、手前からはがきをめくれる高さに。'}
 }},
 changing:{title:'脱衣所の縮尺チェック',steps:{
  basketRack:{id:'baskets',label:'籐かご棚',art:'./art/changing-scale-rack.webp',copy:'主人公が手を伸ばしやすい低い棚に。かごに札をかける遊びはそのまま。'},
  sittingBench:{id:'scale-changing-bench',label:'檜の腰掛け',art:'./art/changing-scale-bench.webp',copy:'座面をひざに近い高さに。通路の幅と足元はそのまま。'},
  exit:{id:'entry',label:'のれん口',copy:'開口を確認。廊下へ戻る位置と、表から見えるのれんは変えていません。'}
 }},
 bath:{title:'大浴場の縮尺チェック',steps:{
  stool:{id:'scale-stool',label:'洗い場の腰掛け',art:'./art/bath-scale-stool.webp',copy:'腰掛けを低くして、立ったときの膝との位置関係を見る。'},
  mirror:{id:'wash',label:'洗い場の鏡',art:'./art/bath-scale-mirror.webp',copy:'縦長の鏡を、腰掛けて使う洗い場に合うコンパクトな形に。'},
  pool:{id:'large',label:'主浴槽の縁',copy:'縁に並んで確認。今回、湯船の形と水面は変えていません。'}
 }}
});
const curtainIds=new Set(['outdoor-door','changing-door','bath-door','lounge-door']);
export function hallwayCurtainHit(spot,adjusted){
 if(!spot.hit||!adjusted||!curtainIds.has(spot.id))return spot.hit;
 return [spot.hit[0],.328,spot.hit[2],spot.hit[3]];
}
export const hallwayPostcardAnchor=adjusted=>adjusted?[710,408]:null;
export const entryBellAnchor=({adjusted=false}={})=>adjusted?[1064,350]:[1064,310];
export const changingTagAnchor=adjusted=>adjusted?[318,429]:[318,373];
export const worldHeroHeight=centerHeroSize(ROOM_ZOOM[scaleRoom])*200/220;
export const heightRatio=key=>Number((fixtures[key].height/worldHeroHeight).toFixed(2));
export const fixtureMask=state=>Object.keys(state??{}).filter(key=>state[key]).join('+')||'original';
export function createScaleSettings(room){
 return Object.fromEntries(Object.entries(scaleProfiles[room]?.steps??{}).filter(([,step])=>step.art).map(([key])=>[key,true]));
}
export function composeFurniture(base,layers,enabled,sheet){
 const active=Object.keys(enabled??{}).filter(key=>enabled[key]&&layers?.[key]);
 if(!active.length)return base;
 sheet.width=base.naturalWidth||base.width;sheet.height=base.naturalHeight||base.height;
 const g=sheet.getContext('2d');
 g.drawImage(base,0,0);
 for(const key of active)g.drawImage(layers[key],0,0,sheet.width,sheet.height);
 return sheet;
}
export function mountScaleCheck(panel,{walk,toggle}){
 const readout=panel.querySelector('[data-scale-steps]'),heading=panel.querySelector('h2');
 let currentRoom=null,buttons={};
 return (room,layers,settings)=>{
  const profile=scaleProfiles[room];
  panel.hidden=!profile;
  if(!profile)return;
  if(currentRoom!==room){
   currentRoom=room;buttons={};readout.replaceChildren();heading.textContent=profile.title;
   panel.setAttribute('aria-label',profile.title);
   for(const [key,d] of Object.entries(profile.steps)){
    const row=document.createElement('article'),head=document.createElement('h3'),copy=document.createElement('p');
    const go=document.createElement('button'),controls=document.createElement('div');
    head.textContent=d.label;copy.textContent=d.copy;
    go.type='button';go.textContent=d.label+'の前に立つ';
    go.addEventListener('click',()=>walk(key));controls.append(go);
    if(d.art){
     const mode=document.createElement('button');mode.type='button';
     mode.setAttribute('aria-label',d.label+'の調整後を表示');
     mode.addEventListener('click',()=>toggle(key));controls.append(mode);buttons[key]=mode;
    }
    row.append(head,copy,controls);readout.append(row);
   }
  }
  for(const [key,mode] of Object.entries(buttons)){
   mode.disabled=!layers?.[key];mode.setAttribute('aria-pressed',String(!!settings?.[key]&&!!layers?.[key]));
   mode.textContent=settings?.[key]&&layers?.[key]?'調整後':'元の背景';
  }
 };
}
