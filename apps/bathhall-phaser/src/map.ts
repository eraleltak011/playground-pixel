import type { LobbyMap, Point, Footprint } from './types.ts';
export interface Fixture extends Footprint {id:string; kind:string}
export interface Zone extends Footprint {id:string; label:string}
export interface Viewpoint extends Point {id:string; label:string;cameraX:number;cameraY:number;zoom:number}
export interface BathData {
  id:string; title:string; grid:{width:number;height:number;tileSize:number};
  spawn:Point; zones:Zone[]; obstacles:Fixture[]; viewpoints:Viewpoint[];
}
export function toWorld(p:Point,tileSize:number):Point { return {x:p.x*tileSize,y:p.y*tileSize}; }
export function adaptBathMap(m:BathData):LobbyMap {
  const tile=m.grid.tileSize, width=m.grid.width*tile, height=m.grid.height*tile;
  const hall=m.zones.find(z=>z.id==='hall')!, threshold=m.zones.find(z=>z.id==='threshold')!;
  if (!hall || !threshold) throw new Error('Required bath zones are missing');
  const objects=m.obstacles.map(r=>({id:r.id,sprite:r.kind,static:true,x:r.x*tile,y:r.y*tile,
    collision:{...toWorld(r,tile),w:r.w*tile,h:r.h*tile}}));
  // The hall has one narrower entrance beyond its south boundary. Treat both
  // areas alongside it as solid rather than letting a rectangle admit the void.
  const edges=[{x:hall.x,y:hall.y+hall.h,w:threshold.x-hall.x,h:m.grid.height-hall.y-hall.h},
    {x:threshold.x+threshold.w,y:hall.y+hall.h,w:hall.x+hall.w-(threshold.x+threshold.w),h:m.grid.height-hall.y-hall.h}];
  edges.forEach((r,i)=>objects.push({id:'outside-'+i,sprite:'outside',static:true,x:r.x*tile,y:r.y*tile,
    collision:{...toWorld(r,tile),w:r.w*tile,h:r.h*tile}}));
  return {id:m.id,name:m.title,width,height,walkable:{
    left:hall.x*tile,top:hall.y*tile,right:(hall.x+hall.w)*tile,bottom:height},
    spawn:toWorld(m.spawn,tile),gridSize:Math.round(tile/4),tileSize:tile,
    player:{frameWidth:48,frameHeight:64,collisionRadius:tile*.24,speed:tile*5.4},
    floor:{width:m.grid.width,height:m.grid.height,tiles:[]},objects,lights:[]};
}
