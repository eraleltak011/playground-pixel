import {deltas,walkable} from './space.js';
import {blenderOpenings} from './blender-art.js';

const directions={
 entry:{entry:'down',noren:'up'},
 hallway:{front:'down','changing-door':'up','bath-door':'up','lounge-door':'up','courtyard-door':'up','shop-door':'right'},
 bath:{entry:'down',window:'up','sauna-door':'up'},changing:{entry:'down','bath-door':'up'},lounge:{entry:'down'},outdoor:{entry:'down'},
 sauna:{entry:'down'},shop:{entry:'down'},courtyard:{entry:'down'}
};
export const isBathCollisionRoom=room=>Object.hasOwn(directions,room);
export const bathThresholdDirection=(room,id)=>directions[room]?.[id]??null;
const openings={
 entry:{noren:[.395,.205,.605,.509],entry:[.405,.895,.596,.949]},
 hallway:{
  'outdoor-door':[.145,.34,.246,.545],'changing-door':[.338,.34,.441,.545],
  'bath-door':[.549,.34,.657,.545],'lounge-door':[.747,.34,.848,.545],
  'courtyard-door':[.892,.33,.953,.540]
 },
 bath:{entry:[.401,.737,.601,.884]},
 changing:{entry:[.397,.750,.571,.883]},
 lounge:{entry:[.378,.750,.594,.891]},
 outdoor:{entry:[.463,.833,.549,.93]},
 sauna:{entry:[.373,.759,.591,.926]},
 shop:{entry:[.397,.753,.607,.929]},
 courtyard:{entry:[.438,.824,.563,.944]}
};
Object.assign(openings,blenderOpenings); // rooms rendered from Blender override the painted boxes
// Only the painted inner opening counts. A door frame, wall or sign is not a hit.
export function bathOpeningAt(room,spots,x,y){
 const art=openings[room];
 if(!art)return null;
 return spots.find(s=>{
  const box=art[s.id];
  return box&&x>=box[0]&&x<=box[2]&&y>=box[1]&&y<=box[3];
 })??null;
}
// Tapping an obstacle or hitting a wall never rounds several tiles onto an exit.
export function bathFloorTarget(map,u,v){
 if(!Number.isFinite(u)||!Number.isFinite(v))return null;
 const x=Math.floor(u*map.cols),y=Math.floor(v*map.rows);
 return walkable(map,x,y)?[x,y]:null;
}
export function bathCanCross(room,id,dir,deliberate=false){
 const expected=bathThresholdDirection(room,id);
 return !expected||deliberate||expected===dir;
}
export function bathLanding(map,room,id){
 const d=deltas[bathThresholdDirection(room,id)];
 const spot=map.spots.find(s=>s.id===id);
 if(!d||!spot)return null;
 const [x,y]=spot.at,inside=[x-d[0],y-d[1]];
 return walkable(map,...inside)?inside:null;
}
