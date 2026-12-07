// Calibrated to the baked clay plates (1440×811). The jet follows each
// physical spout, then the surface particles travel inside the bath mask.
const curves={
 bath:{pool:'large',stream:[[254,300],[272,294],[292,333],[300,365]],wide:[12,19],dir:[.63,1],distance:145},
 outdoor:{pool:'large',stream:[[196,307],[224,302],[243,348],[246,383]],wide:[13,21],dir:[.61,1],distance:178}
};
import {blenderFlows,blenderCold} from './blender-art.js';
Object.assign(curves,blenderFlows); // rooms rendered from Blender measure their own spout
export const coldCurve=[[1273,560],[1272,571],[1263,581],[1252,587]];
export const flowFor=(slug)=>curves[slug]??null;
const hash=(i)=>{const x=Math.sin(i*127.1+39.13)*43758.5453;return x-Math.floor(x);};
const loop=(v)=>v-Math.floor(v);
const lerp=(a,b,q)=>a+(b-a)*q;
export function cubicAt(points,n){
 const z=1-n, a=z*z*z,b=3*z*z*n,c=3*z*n*n,d=n*n*n;
 return [points[0][0]*a+points[1][0]*b+points[2][0]*c+points[3][0]*d,points[0][1]*a+points[1][1]*b+points[2][1]*c+points[3][1]*d];
}
function dot(g,x,y,rx,ry,color){
 g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
}
function stroke(g,pts,w,color){
 g.lineWidth=w;g.strokeStyle=color;g.beginPath();
 for(const [i,[x,y]] of pts.entries())i?g.lineTo(x,y):g.moveTo(x,y);g.stroke();
}
function piece(path,start,end,offset,t){
 const v=[];
 for(let j=0;j<=5;j++){
  const u=lerp(start,end,j/5);const [x,y]=cubicAt(path,u);
  v.push([x+offset*(.86+.27*u)+Math.sin(t*7+offset*.34+u*8.5)*.9,y]);
 }
 return v;
}
const white=(a)=>'rgba(255,247,218,'+Math.max(0,a)+')';
const aqua=(a)=>'rgba(211,255,250,'+Math.max(0,a)+')';
function falling(g,path,w,t,hot){
 const ink=hot?white:aqua,large=hot?39:25,threads=hot?9:3;
 const [x0,y0]=path[0],[x1,y1]=path[3];
 const a=g.createLinearGradient(x0,y0,x1,y1);
 a.addColorStop(0,hot?'#fdf0d7a8':'#dafff2a6');
 a.addColorStop(.35,hot?'#e7eddd49':'#b4e1e3a0');a.addColorStop(.9,hot?'#c4fded65':'#f0ffefb8');a.addColorStop(1,hot?'#ecffe9aa':'#c1fff7dc');
 // A translucent water sheet, with bright short threads moving with gravity.
 if(hot){
  g.beginPath();
  for(let side=0;side<2;side++)for(let i=0;i<=18;i++){
   const u=side?1-i/18:i/18,[x,y]=cubicAt(path,u);
   const dx=lerp(w[0],w[1],u)+Math.sin(u*8+t*7)*1.3;
   const px=x+(side?-1:1)*dx;
   if(side===0&&i===0)g.moveTo(px,y);else g.lineTo(px,y);
  }
  g.closePath();g.fillStyle=a;g.fill();
 }else {
  stroke(g,piece(path,0,1,0,t),5.7,'#92cfe3a4');
  stroke(g,piece(path,0,1,-1,t),2.2,'#ebfff0dc');
 }
 for(let i=0;i<large;i++){
  const age=loop(t*(hot?1.92:2.45)+hash(i*11+19)),v=age*age;
  const end=Math.min(1,v+.085+.12*age*hash(i+82));
  const d=(hash(i+1)-.5)*2*lerp(w[0],w[1],v)*.86;
  stroke(g,piece(path,v,end,d,t),hot?1.5+hash(i+120)*2.7:1+hash(i+120)*1.5,ink((hot?.30:.43)+hash(i+15)*.55));
 }
 for(let j=0;j<threads;j++){
  const off=(j/Math.max(1,threads-1)-.5)*w[0]*1.45;
  const s=loop(t*1.51+j*.283);
  const seen=1-Math.abs(s-.5)*1.38;
  stroke(g,piece(path,s*.7,Math.min(1,s*.7+.19),off,t),hot?1.25:1.2,ink(seen*(hot?.53:.76)));
 }
}
function splash(g,[x,y],t,hot){
 const ink=hot?white:aqua,scale=hot?1:.44;
 for(let i=0;i<(hot?20:10);i++){
  const age=loop(t*(1.7+hash(i+11)*.38)+hash(i+210)),jump=Math.sin(age*Math.PI);
  const spread=(hash(i+160)-.48)*(13+age*58)*scale,depth=(hash(i*3+23)-.44)*(8+age*14)*scale;
  const yy=y+depth-jump*(6+hash(i+32)*15)*scale,xx=x+spread;
  dot(g,xx,yy,(1.05+hash(i+34)*2.5)*scale+(.1*(1-age)),(1.13+hash(i+70)*1.7)*scale,ink((1-age)*.80));
 }
 for(let i=0;i<4;i++){
  const u=loop(t*1.68+i*.25),rx=(5+u*39)*scale,ry=(2+u*13)*scale;
  g.strokeStyle=ink((1-u)*(.58-i*.04));g.lineWidth=(1.2+1.7*(1-u))*scale;
  g.beginPath();g.ellipse(x,y+1+u*3,rx,ry,0,0,Math.PI*2);g.stroke();
 }
}
function inPool(g,edge,W,H,fn){
 g.save();g.beginPath();
 for(const [i,[x,y]] of edge.entries())i?g.lineTo(x*W,y*H):g.moveTo(x*W,y*H);
 g.closePath();g.clip();fn();g.restore();
}
function drift(g,[ox,oy],dir,distance,t){
 for(let i=0;i<40;i++){
  const q=loop(t*(.57+hash(i+53)*.34)+hash(i*7+10)),v=q**.74;
  const f=Math.sin(q*Math.PI),step=v*distance,side=(hash(i+99)-.5)*(.18+.83*v)*134;
  const x=ox+step*dir[0]+side+Math.sin(i+t*2.8)*4*v,y=oy+step*dir[1]-side*.29+Math.cos(i*3.7+t*2.2)*2.2;
  if(i%3===0){
   g.lineWidth=1.2+hash(i)*1.14;g.strokeStyle=white(f*(.37+hash(i+205)*.38));
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+4+v*6,y-2-v*3,x+8+v*9,y+v*1.9);g.stroke();
  }else{
   const r=1.4+hash(i+100)*2.2;
   dot(g,x,y,r,r*.51,aqua(f*.56));
  }
 }
}
export function paintFlow(g,slug,map,W,H,t,coldOn){
 const hot=flowFor(slug);
 g.save();g.lineCap='round';g.lineJoin='round';
 if(hot){
  const b=map.water.find(w=>w.id===hot.pool);
  if(b){
   const impact=hot.stream[3];
   inPool(g,b.edge,W,H,()=>{drift(g,impact,hot.dir,hot.distance,t);splash(g,impact,t,true);});
   falling(g,hot.stream,hot.wide,t,true);
  }
 }
 if(slug==='bath'&&coldOn){
  const cold=blenderCold[slug]??coldCurve;
  splash(g,cold[3],t,false);
  falling(g,cold,[1.8,2.4],t,false);
 }
 g.restore();
}
