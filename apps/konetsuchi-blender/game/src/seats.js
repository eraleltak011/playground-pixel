// Seats (stools) rendered in Blender as separate sprites, lit and occluded like the room.
// They are depth-sorted with the people, and stepping onto a seat's cell sits the hero on it.
// The hero sits with the pack's sit frames (see hero-pack.js), feet on the floor in front of it.
// Other room props that people can walk behind (shelves, stacked buckets) are sprites too, so
// they cover the hero instead of being walked through.
import {blenderSeats,blenderProps} from './blender-art.js';

const images=new Map();
export const propsFor=room=>blenderProps[room]??[];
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
export function preloadSeats(room){for(const s of [...seatsFor(room),...propsFor(room)])image(room,s.id);}
export function paintSeat(g,room,seat){
 const img=image(room,seat.id);
 if(!img.complete||!img.naturalWidth)return;
 const [x,y,w,h]=seat.rect;g.drawImage(img,x,y,w,h);
}
export const paintPropSprite=paintSeat;
// Where the hero's feet go while seated: on the floor just in front of the stool, toward the
// direction it faces, so the sit frame's hips land on the seat.
export const sitFoot=seat=>[seat.foot[0]+(seat.face==='left'?8:seat.face==='right'?-8:0),seat.foot[1]+2];
