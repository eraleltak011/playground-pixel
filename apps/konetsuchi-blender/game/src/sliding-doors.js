// Sliding koshi-do rendered in Blender (see blender/hallway.py).
// Each door has frames /art/doors/<room>-<id>-<k>.webp, k=0 closed .. n-1 open, cropped
// at rect [x,y,w,h] of the 1440x811 plate. Frames go through the same light plate as the
// room, so day/night tone matches, and are painted over the room before the people.
import {blenderDoors} from './blender-art.js';
import {prepareLightPlate} from './light.js';

const images=new Map(),plates=new Map();
let motion=null; // {room,id,from,to,start,dur,done}

const doorsOf=room=>blenderDoors[room]??{};
export const hasSlidingDoor=(room,id)=>Object.hasOwn(doorsOf(room),id);

function image(room,id,k){
 const key=`${room}-${id}-${k}`;
 if(!images.has(key))images.set(key,new Promise((ok,fail)=>{
  const img=new Image();img.onload=()=>ok(img);img.onerror=fail;img.src=`./art/doors/${key}.webp`;
 }));
 return images.get(key);
}
export function preloadDoors(room){
 for(const [id,d] of Object.entries(doorsOf(room)))for(let k=0;k<d.frames;k++)image(room,id,k).catch(()=>{});
}
// The frame lit like the room: paste it on a blank plate, run the light pass, keep the crop.
async function plate(room,id,k,scene,tone,W,H){
 const key=`${room}-${id}-${k}:${scene}:${tone}`;
 if(!plates.has(key))plates.set(key,image(room,id,k).then(img=>{
  const [x,y,w,h]=doorsOf(room)[id].rect;
  const full=document.createElement('canvas');full.width=W;full.height=H;
  full.getContext('2d').drawImage(img,x,y,w,h);
  const lit=prepareLightPlate(full,scene,tone,W,H);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  c.getContext('2d').drawImage(lit,x,y,w,h,0,0,w,h);
  return c;
 }));
 return plates.get(key);
}
const ready=new Map();
// Slide door `id` from frame position `from` to `to` (0 closed, 1 open). Resolves when done.
export async function slideDoor(room,id,{from=0,to=1,dur=360,scene,tone,W=1440,H=811,reduced=false}={}){
 const d=doorsOf(room)[id];if(!d)return;
 try{
  const frames=await Promise.all(Array.from({length:d.frames},(_,k)=>plate(room,id,k,scene,tone,W,H)));
  ready.set(`${room}-${id}:${tone}`,frames);
 }catch{return;}
 if(reduced){motion=to>0?{room,id,from:to,to,start:0,dur:1,tone}:null;return;}
 return new Promise(done=>{motion={room,id,from,to,start:performance.now(),dur,tone,done};});
}
export const doorMoving=()=>!!motion&&!!motion.done;
export function clearDoors(){motion?.done?.();motion=null;}
// Paint the moving (or held-open) door. Call right after drawing the room plate.
export function paintDoors(g,room,ms){
 if(!motion||motion.room!==room)return;
 const d=doorsOf(room)[motion.id],frames=ready.get(`${room}-${motion.id}:${motion.tone}`);
 if(!d||!frames)return;
 const q=Math.min(1,Math.max(0,(ms-motion.start)/motion.dur)),e=q<.5?2*q*q:1-2*(1-q)*(1-q);
 const pos=motion.from+(motion.to-motion.from)*e,k=Math.round(pos*(d.frames-1));
 const [x,y]=d.rect;g.drawImage(frames[k],x,y);
 if(q>=1&&motion.done){const done=motion.done;motion.done=null;if(motion.to===0)motion=null;done();}
}
