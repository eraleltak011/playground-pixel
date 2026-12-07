import {canTraverse} from './space.js';

const arrivalOnly=new Set(['entry','front','genkan','from-home','alight']);
function clearReach(map,from,to,dx,dy,distance){
 if(distance===1)return canTraverse(map,from,to);
 const horizontal=[from[0]+Math.sign(dx),from[1]];
 const vertical=[from[0],from[1]+Math.sign(dy)];
 const via=mid=>canTraverse(map,from,mid)&&canTraverse(map,mid,to);
 // A diagonal cannot reach around a closed corner or skip across a footprint.
 return dx&&dy?via(horizontal)&&via(vertical):via(dx?horizontal:vertical);
}
export function inspectableAt(map,cell,threshold){
 if(!map||!cell)return null;
 let nearest=null,best=Infinity;
 for(const spot of map.spots){
  if(!spot.note||spot.room||spot.id===threshold||arrivalOnly.has(spot.id))continue;
  const dx=spot.at[0]-cell[0],dy=spot.at[1]-cell[1];
  const steps=Math.abs(dx)+Math.abs(dy),distance=dx*dx+dy*dy;
  if(steps===0)return spot;
  if(steps<=2&&distance<best&&clearReach(map,cell,spot.at,dx,dy,steps)){
   nearest=spot;best=distance;
  }
 }
 return nearest;
}

// In the standard atlas the visible crown is ~200 px above the sole.
// The marker stays a few screen pixels above that crown at any camera zoom.
export function overheadAnchor(foot,{size,zoom,lift=0,top=false}){
 const rise=top?45+(lift*.42):(200+lift)*size/220;
 return [foot[0],foot[1]-rise-32/zoom];
}

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function markerPosition(frame,world){
 const {zoom,x,y,left,top,width,height,viewW,viewH}=frame;
 return [
  100*clamp((world[0]-x)*zoom+left,left+viewW*.055,left+viewW*.945)/width,
  100*clamp((world[1]-y)*zoom+top,top+viewH*.08,top+viewH*.89)/height
 ];
}
export function mountExamineMarker(stage,onUse){
 const button=stage.ownerDocument.createElement('button');
 button.type='button';button.id='examine-marker';button.hidden=true;
 const icon=stage.ownerDocument.createElement('span');icon.textContent='！';icon.setAttribute('aria-hidden','true');
 button.append(icon);stage.append(button);
 button.addEventListener('click',onUse);
 let key='';
 return function show(spot,label,pos){
  if(!spot){if(!button.hidden)button.hidden=true;key='';return;}
  const next=[spot.id,spot.label,label,...pos.map(x=>x.toFixed(2))].join('|');
  if(next===key)return;
  key=next;button.hidden=false;
  button.dataset.spot=spot.id;
  button.setAttribute('aria-label',spot.label+'：'+label);
  button.style.left=pos[0]+'%';button.style.top=pos[1]+'%';
 };
}
