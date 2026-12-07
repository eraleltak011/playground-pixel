import {canTraverse,deltas,walkable} from './space.js';
// One tile takes this long. Shared by the walker, the renderer and the tests.
export const STEP_MS=155;
const opposite={up:'down',down:'up',left:'right',right:'left'};
// Held directions arrive oldest first. The newest press wins; if a wall is in
// the way, an older held key that is not its opposite slides along the wall,
// so holding ↑+→ into a counter keeps walking instead of stopping dead.
export function pickHeldDirection(map,cell,held,allowed=()=>true){
 const dirs=[...held].filter(d=>deltas[d]&&allowed(d));
 const want=dirs.at(-1);
 if(!want)return null;
 const can=d=>canTraverse(map,cell,[cell[0]+deltas[d][0],cell[1]+deltas[d][1]]);
 if(can(want))return {dir:want,slide:false};
 for(let i=dirs.length-2;i>=0;i--){
  const d=dirs[i];
  if(d!==want&&d!==opposite[want]&&can(d))return {dir:d,slide:true};
 }
 return {dir:want,slide:false};
}
// A tap that lands on an object's padding, or just beside it, settles on the
// nearest open tile within one tile of the finger instead of being ignored.
// Only taps on the floor itself are corrected: a tap on a wall, window or sill
// projects outside the floor grid and is ignored, so it can never pull the
// walker across the room. Tiles listed in `avoid` (doors) are skipped.
export function snapTapCell(map,gx,gy,{avoid=[],reach=1}={}){
 if(!Number.isFinite(gx)||!Number.isFinite(gy))return null;
 if(gx<0||gy<0||gx>=map.cols||gy>=map.rows)return null;
 const tx=Math.floor(gx),ty=Math.floor(gy);
 if(walkable(map,tx,ty))return [tx,ty];
 const skip=new Set(avoid.map(([x,y])=>x+':'+y));
 let best=null,dist=Infinity;
 for(let y=ty-1;y<=ty+1;y++)for(let x=tx-1;x<=tx+1;x++){
  if(skip.has(x+':'+y)||!walkable(map,x,y))continue;
  const d=Math.hypot(x+.5-gx,y+.5-gy);
  if(d<=reach+.5&&d<dist){best=[x,y];dist=d;}
 }
 return best;
}
// The time a frame overshoots one tile carries into the next, so a held key or
// a routed path walks at an even pace instead of losing a few ms per tile.
export function carryOver(t){return Math.max(0,Math.min(STEP_MS*.5,t-STEP_MS));}
