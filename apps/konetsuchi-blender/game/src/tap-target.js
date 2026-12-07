import {footprintAt} from './object-footprints.js';
import {bathFloorTarget,bathOpeningAt} from './bath-collision.js';
import {snapTapCell} from './walk-input.js';
import {walkPortal} from './walk-portals.js';
const same=(a,b)=>a?.[0]===b?.[0]&&a?.[1]===b?.[1];
// Where a tap inside the bathhouse sends the walker. x and y are the tap in the
// backdrop's 0–1 coordinates; floor() turns them into 0–1 floor coordinates.
// Returns null (ignore), {cross:true,spot} (walk through the door under the
// walker), or {to,spot} (walk to a tile; spot is a landmark there, if any).
export function bathTapTarget({map,room,rooms,floor,cell,x,y}){
 // Tapping the water or a solid object never walks.
 if(footprintAt(map,[x,y],{buffer:false}))return null;
 const gate=bathOpeningAt(room,map.spots,x,y);
 if(gate)return same(gate.at,cell)?{cross:true,spot:gate}:{to:gate.at,spot:gate};
 const [u,v]=floor(x,y);
 const doors=map.spots.filter(s=>walkPortal(room,s,rooms)).map(s=>s.at);
 const to=bathFloorTarget(map,u,v)??snapTapCell(map,u*map.cols,v*map.rows,{avoid:doors});
 if(!to)return null;
 return {to,spot:map.spots.find(s=>same(s.at,to)&&!walkPortal(room,s,rooms))??null};
}
