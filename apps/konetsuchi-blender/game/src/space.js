import {crossesFootprint,footprintAt} from './object-footprints.js';
// Scene geometry is authored on a rectilinear floor grid; the backdrop is perspective.
// Two reciprocal transforms keep phone taps, routing and feet in the same projected grid.
export function projector(quad) {
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=quad;
 const sx=x0-x1+x2-x3,sy=y0-y1+y2-y3;
 const ax=x1-x2,ay=y1-y2,bx=x3-x2,by=y3-y2,det=ax*by-ay*bx;
 if(Math.abs(det)<1e-12)throw new Error('Invalid floor projection');
 const g=(sx*by-sy*bx)/det,h=(ax*sy-ay*sx)/det;
 const a=x1-x0+g*x1,b=x3-x0+h*x3,c=x0,d=y1-y0+g*y1,e=y3-y0+h*y3,f=y0;
 return {
   screen(u,v){const den=g*u+h*v+1;return [(a*u+b*v+c)/den,(d*u+e*v+f)/den];},
   floor(x,y){const aa=a-x*g,bb=b-x*h,dd=d-y*g,ee=e-y*h,uu=x-c,vv=y-f,k=aa*ee-bb*dd;
     return [(uu*ee-bb*vv)/k,(aa*vv-uu*dd)/k];}
 };
}
export const deltas={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
export function mapsize(map){return [map.cols,map.rows];}
const footprintGrid=new WeakMap();
function groundPoint(map,x,y){
 let grid=footprintGrid.get(map);
 if(!grid){grid={p:projector(map.projection),cells:new Map(),edges:new Map()};footprintGrid.set(map,grid);}
 const id=y*map.cols+x;
 if(!grid.cells.has(id))grid.cells.set(id,grid.p.screen((x+.5)/map.cols,(y+.5)/map.rows));
 return grid.cells.get(id);
}
export function walkable(map,x,y) {
 return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<map.cols&&y<map.rows
 && !map.blocked.some(({rect:[a,b,w,h]})=>x>=a&&y>=b&&x<a+w&&y<b+h)
 && (!map.footprints?.length||!footprintAt(map,groundPoint(map,x,y)));
}
export function canTraverse(map,from,to){
 if(!walkable(map,...to)||Math.abs(to[0]-from[0])+Math.abs(to[1]-from[1])!==1)return false;
 if(!map.footprints?.length)return true;
 const a=groundPoint(map,...from),b=groundPoint(map,...to);
 const i=from[1]*map.cols+from[0],j=to[1]*map.cols+to[0],key=Math.min(i,j)+':'+Math.max(i,j);
 const edges=footprintGrid.get(map).edges;
 if(!edges.has(key))edges.set(key,!crossesFootprint(map,a,b));
 return edges.get(key);
}
const key=([x,y])=>x+':'+y;
export function route(map,start,goal) {
 if(!walkable(map,...start)||!walkable(map,...goal))return null;
 const via=new Map([[key(start),null]]), queue=[start];
 for(let i=0;i<queue.length;i++){
   const p=queue[i];
   if(key(p)===key(goal)){
     const path=[];for(let q=p;via.get(key(q));q=via.get(key(q)))path.push(q);
     return path.reverse();
   }
   for(const [dx,dy] of Object.values(deltas)){
     const x=p[0]+dx,y=p[1]+dy;
     if(!via.has(key([x,y]))&&canTraverse(map,p,[x,y])){const n=[x,y];queue.push(n);via.set(key(n),p);}
   }
 }
 return null;
}
export function nearWalkable(map,from,x,y) {
 const [cols,rows]=mapsize(map), tx=Math.floor(x),ty=Math.floor(y);
 if(walkable(map,tx,ty))return [tx,ty];
 const choices=[];
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)if(walkable(map,i,j)&&Math.abs(i+.5-x)+Math.abs(j+.5-y)<=4.5){
   choices.push([i,j,Math.hypot(i+.5-x,j+.5-y)+.03*Math.hypot(i-from[0],j-from[1])]);
 }
 choices.sort((a,b)=>a[2]-b[2]);
 return choices.find(n=>route(map,from,n.slice(0,2)))?.slice(0,2)??null;
}
