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
// t: seconds. night: steam reads brighter against the dark plate.
export function paintSteam(g,room,map,W,H,t,{night=false,still=false}={}){
 const pools=steamPools(room,map);
 if(!pools.length)return;
 const img=puff();
 g.save(); // plain alpha: 'screen' vanished on the bright clay plates
 for(const [pi,w] of pools.entries()){
  const xs=w.edge.map(p=>p[0]*W),ys=w.edge.map(p=>p[1]*H);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const span=x1-x0,n=Math.max(8,Math.round(span/18));
  for(let i=0;i<n;i++){
   const seed=pi*97+i,life=7+hash(seed)*5;                    // seconds per wisp
   const q=still?hash(seed+3):((t/life+hash(seed+1))%1);        // 0 born at the surface .. 1 gone
   const bx=x0+span*(.08+.84*hash(seed+2)),by=y0+(y1-y0)*(.35+.5*hash(seed+4));
   const rise=q*(110+80*hash(seed+5)),sway=Math.sin(t*.5+seed)*10*q+q*q*18*(hash(seed+6)-.5);
   const size=(30+60*q)*(.8+.5*hash(seed+7));
   const a=Math.sin(q*Math.PI)**1.2*(night?.30:.24);
   g.globalAlpha=a;
   g.drawImage(img,bx+sway-size,by-rise-size*.7,size*2,size*1.4);
  }
  // a low haze that hugs the water
  g.globalAlpha=night?.16:.12;
  const hx=(x0+x1)/2+Math.sin(t*.2+pi)*12,hy=(y0+y1)/2;
  g.drawImage(img,hx-span*.6,hy-(y1-y0)*.9,span*1.2,(y1-y0)*1.4);
 }
 g.restore();
}
