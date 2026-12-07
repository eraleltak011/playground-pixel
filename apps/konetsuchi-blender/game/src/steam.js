// Drifting steam over hot water. Wisps rise from each pool's surface, sway, swell and fade.
// Pools come from the map (`water`: normalized edge + center), so any room with water steams.
// Cold pools (id 'small' in the bath = 水風呂, or anything named cold) stay clear.
const puff=(()=>{
 let c=null;
 return ()=>{
  if(c)return c;
  c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,'rgba(255,250,240,1)');r.addColorStop(.45,'rgba(255,248,236,.55)');r.addColorStop(1,'rgba(255,246,232,0)');
  g.fillStyle=r;g.fillRect(0,0,64,64);
  return c;
 };
})();
const hash=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const COLD=new Set(['cold']);
// rooms whose 'small' pool is a cold plunge
const coldSmall=new Set(['bath']);
export function steamPools(room,map){
 return (map?.water??[]).filter(w=>!COLD.has(w.id)&&!(coldSmall.has(room)&&w.id==='small'));
}
// Emitters: hot pools (edge bbox) plus any extra map.steam boxes [x0,y0,x1,y1] (e.g. a sauna stove).
function emitters(room,map,W,H){
 const out=steamPools(room,map).map(w=>{
  const xs=w.edge.map(p=>p[0]*W),ys=w.edge.map(p=>p[1]*H);
  return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys),1];
 });
 for(const [x0,y0,x1,y1,k=1.3] of map?.steam??[])out.push([x0*W,y0*H,x1*W,y1*H,k]);
 return out;
}
// Room-wide steam: how thick the air is in each room (the sauna is the densest).
export const HAZE={bath:1,sauna:1.9,outdoor:.45,changing:.3};
const lerp=(a,b,q)=>a+(b-a)*q;
// Wisps spread over the whole floor (map.projection: back-left, back-right, front-right, front-left),
// drifting and rising, plus a soft veil that thickens toward the ceiling.
function paintHaze(g,img,map,W,H,t,k,night,still){
 const q=map?.projection;if(!q||q.length<4)return;
 const at=(u,v)=>[lerp(lerp(q[0][0],q[1][0],u),lerp(q[3][0],q[2][0],u),v)*W,lerp(lerp(q[0][1],q[1][1],u),lerp(q[3][1],q[2][1],u),v)*H];
 const top=Math.min(q[0][1],q[1][1])*H,bottom=Math.max(q[2][1],q[3][1])*H;
 const veil=g.createLinearGradient(0,top-H*.35,0,bottom);
 const a=(night?.2:.16)*k;
 veil.addColorStop(0,`rgba(255,248,238,${Math.min(.55,a*1.5)})`);veil.addColorStop(.6,`rgba(255,248,238,${a})`);veil.addColorStop(1,`rgba(255,248,238,${a*.35})`);
 g.globalAlpha=1;g.fillStyle=veil;g.fillRect(0,0,W,H);
 const n=Math.round(46*k);
 for(let i=0;i<n;i++){
  const seed=500+i,life=9+hash(seed)*9;
  const p=still?hash(seed+3):((t/life+hash(seed+1))%1);
  const u=(hash(seed+2)+t*.012*(hash(seed+8)-.5))%1,v=.1+.85*hash(seed+4);
  const [bx,by]=at((u+1)%1,v);
  const rise=p*(160+140*hash(seed+5)),sway=Math.sin(t*.3+seed)*22*p;
  const size=(70+150*p)*(.7+.6*hash(seed+7))*(.6+.5*v);
  g.globalAlpha=Math.sin(p*Math.PI)**1.2*(night?.2:.16)*Math.min(1.4,k);
  g.drawImage(img,bx+sway-size,by-rise-size*.6,size*2,size*1.2);
 }
}
// t: seconds. night: steam reads brighter against the dark plate.
export function paintSteam(g,room,map,W,H,t,{night=false,still=false}={}){
 const list=emitters(room,map,W,H),k=HAZE[room]??0;
 if(!list.length&&!k)return;
 const img=puff();
 g.save(); // plain alpha: 'screen' vanished on the bright clay plates
 if(k)paintHaze(g,img,map,W,H,t,k,night,still);
 for(const [pi,[x0,y0,x1,y1,k]] of list.entries()){
  const span=x1-x0,n=Math.max(10,Math.round(span/11*k));
  for(let i=0;i<n;i++){
   const seed=pi*97+i,life=6+hash(seed)*6;                    // seconds per wisp
   const q=still?hash(seed+3):((t/life+hash(seed+1))%1);        // 0 born at the surface .. 1 gone
   const bx=x0+span*(.04+.92*hash(seed+2)),by=y0+(y1-y0)*(.3+.6*hash(seed+4));
   const rise=q*(130+110*hash(seed+5))*k,sway=Math.sin(t*.45+seed)*14*q+q*q*30*(hash(seed+6)-.5);
   const size=(34+80*q)*(.75+.55*hash(seed+7));
   const a=Math.sin(q*Math.PI)**1.1*(night?.36:.30);
   g.globalAlpha=a;
   g.drawImage(img,bx+sway-size,by-rise-size*.7,size*2,size*1.4);
  }
  // a low haze that hugs the surface, breathing slowly
  g.globalAlpha=(night?.22:.17)*(.8+.2*Math.sin(t*.6+pi));
  const hx=(x0+x1)/2+Math.sin(t*.2+pi)*14,hy=(y0+y1)/2;
  g.drawImage(img,hx-span*.65,hy-(y1-y0)*1.1,span*1.3,(y1-y0)*1.6);
 }
 g.restore();
}
