// Ground footprints are traced in the background image's normalized coordinates.
// X is corrected for the asset aspect ratio so the feet's padding is circular.
const ASPECT=1440/811, EPS=1e-9;
const meshes=new WeakMap();
const px=([x,y])=>[x*ASPECT,y];
const diff=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
function distance2(p,a,b){
 const [dx,dy]=diff(b,a),[x,y]=diff(p,a);
 const t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
 return (x-dx*t)**2+(y-dy*t)**2;
}
function inside([x,y],points){
 let hit=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [ax,ay]=points[i],[bx,by]=points[j];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
 }
 return hit;
}
function intersects(a,b,c,d){
 const m=diff(b,a),n=diff(d,c),v=diff(c,a),det=cross(m,n);
 if(Math.abs(det)<EPS)return false;
 const s=cross(v,n)/det,t=cross(v,m)/det;
 return s>=-EPS&&s<=1+EPS&&t>=-EPS&&t<=1+EPS;
}
function shapes(map){
 if(!map.footprints?.length)return [];
 if(!meshes.has(map))meshes.set(map,map.footprints.filter(p=>p.points?.length>=3).map(p=>{
  const points=p.points.map(px);
  return {points,edges:points.map((a,i)=>[a,points[(i+1)%points.length]]),pad:Math.max(0,p.pad??0)};
 }));
 return meshes.get(map);
}
export function footprintAt(map,point,{buffer=true}={}){
 if(!map.footprints?.length)return false;
 const p=px(point);
 return shapes(map).some(({points,edges,pad})=>inside(p,points)||
  (buffer&&edges.some(([a,b])=>distance2(p,a,b)<=pad**2+EPS)));
}
export function crossesFootprint(map,from,to){
 if(!map.footprints?.length)return false;
 const a=px(from),b=px(to);
 return shapes(map).some(({points,edges,pad})=>inside(a,points)||inside(b,points)||edges.some(([c,d])=>{
  if(intersects(a,b,c,d))return true;
  return Math.min(distance2(a,c,d),distance2(b,c,d),distance2(c,a,b),distance2(d,a,b))<=pad**2+EPS;
 }));
}
