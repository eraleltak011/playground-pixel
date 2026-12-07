import {passageThreshold} from './bath-passage.js';
import {arrivingAt} from './facilities.js';

// The map's real doors and the bath's return thresholds share one walk rule.
// Boarding remains a deliberate action (a stop can also be used for timetables).
export function walkPortal(room,spot,rooms){
 if(!spot||room.startsWith('lab-'))return null;
 let to=spot.room;
 if(!to&&room!=='entry'&&spot.id===passageThreshold(room))to=room==='outdoor'?'bath':'hallway';
 if(!to||to===room||!Object.hasOwn(rooms,to)||(room==='station'&&to==='town'))return null;
 return {to,arrive:arrivingAt(to,room)};
}
export function walkPortalAt(room,spots,cell,rooms){
 if(!cell)return null;
 for(const spot of spots){
  if(spot.at[0]!==cell[0]||spot.at[1]!==cell[1])continue;
  const portal=walkPortal(room,spot,rooms);if(portal)return portal;
 }
 return null;
}
