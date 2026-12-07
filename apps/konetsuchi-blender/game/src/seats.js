// Seats (stools) rendered in Blender as separate sprites, lit and occluded like the room.
// They are depth-sorted with the people, and stepping onto a seat's cell sits the hero on it.
// The sitting pose itself comes with the hero model later: until then the hero is drawn at the
// seat top, facing the seat's direction, slightly compressed (see SIT_SQUASH).
import {blenderSeats} from './blender-art.js';

const images=new Map();
export const SIT_SQUASH=.72;
export const seatsFor=room=>blenderSeats[room]??[];
export function seatAt(room,cell){
 if(!cell)return null;
 return seatsFor(room).find(s=>s.cell[0]===cell[0]&&s.cell[1]===cell[1])??null;
}
function image(room,id){
 const key=room+'-'+id;
 if(!images.has(key)){
  const img=new Image();img.src=`./art/sprites/${key}.webp`;images.set(key,img);
 }
 return images.get(key);
}
export function preloadSeats(room){for(const s of seatsFor(room))image(room,s.id);}
export function paintSeat(g,room,seat){
 const img=image(room,seat.id);
 if(!img.complete||!img.naturalWidth)return;
 const [x,y,w,h]=seat.rect;g.drawImage(img,x,y,w,h);
}
// Where the hero's feet go while seated (placeholder): on the floor just in front of the stool,
// toward the mirror, so the compressed figure's hips line up with the seat.
export const sitFoot=seat=>[seat.foot[0]+(seat.face==='left'?-10:seat.face==='right'?10:0),seat.foot[1]+3];
