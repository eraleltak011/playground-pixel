// Ambient-only passes for six neighborhood plates. Coordinates are fractions of the source plate.
const TAU=Math.PI*2;
const beat=(t,phase=0,speed=1)=>.5+.5*Math.sin(t*speed+phase);
const rgba=(rgb,a)=>'rgba('+rgb+','+Math.max(0,Math.min(1,a))+')';
function oval(g,x,y,rx,ry){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);}
function halo(g,W,H,x,y,r,rgb,alpha,flat=1){
 const px=x*W,py=y*H,R=r*W;
 g.save();g.translate(px,py);g.scale(1,flat);
 const c=g.createRadialGradient(0,0,0,0,0,R);c.addColorStop(0,rgba(rgb,alpha));c.addColorStop(.42,rgba(rgb,alpha*.37));c.addColorStop(1,rgba(rgb,0));
 g.fillStyle=c;g.fillRect(-R,-R,R*2,R*2);g.restore();
}
function shape(g,W,H,pts,color){
 g.fillStyle=color;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x*W,y*H):g.moveTo(x*W,y*H));g.closePath();g.fill();
}
function glass(g,W,H,t,region,strength,phase=0){
 const [x,y,w,h]=region,q=((t*.17+phase)%1+1)%1;
 const x0=(x+(q*1.43-.38)*w)*W,y0=y*H;
 g.save();g.beginPath();g.rect(x*W,y*H,w*W,h*H);g.clip();
 const a=w*W*.24,c=g.createLinearGradient(x0-a,y0,x0+a,y0);
 c.addColorStop(0,'rgba(255,236,198,0)');c.addColorStop(.5,rgba('255,236,198',strength*Math.sin(Math.PI*q)));c.addColorStop(1,'rgba(255,236,198,0)');
 g.translate(x0,y0);g.transform(1,0,-.16,1,0,0);g.fillStyle=c;g.fillRect(-a,0,a*2,h*H);
 g.restore();
}
function leaf(g,W,H,x,y,theta,size,green,alpha){
 g.save();g.translate(W*x,H*y);g.rotate(theta);const s=W*size;
 g.fillStyle=rgba(green,alpha);g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(-s*.24,-s*.66,s,0);g.quadraticCurveTo(s*.22,s*.68,-s,0);g.fill();
 g.strokeStyle=rgba('244,220,142',alpha*.6);g.lineWidth=Math.max(.55,W*.00048);g.beginPath();g.moveTo(-s*.6,0);g.lineTo(s*.55,0);g.stroke();g.restore();
}
function town(g,W,H,t,night){
 // Branch shadows nearest the plate's upper-left tree drift across the curb, with only a few tiny detached leaves.
 for(let i=0;i<7;i++){
  const q=((t/(8+i*.55)+i*.37)%1+1)%1,x=.008+q*.33,y=.496+q*.155+Math.sin(q*7+i)*.028;
  leaf(g,W,H,x,y,t*.75+i*1.7,.0032+i%3*.0009,i%3===0?'178,135,55':'138,151,64',(night?.34:.75)*Math.sin(Math.PI*q));
 }
 for(let j=0;j<6;j++)halo(g,W,H,.014+j*.023+Math.sin(t*.52+j)*.006,.59+j%3*.018,.026,'86,64,78',night?.052:.12,.60);
 // A longer window glint crosses the shop panes, leaving the painted awning fixed.
 glass(g,W,H,t,[.661,.332,.174,.17],night?.23:.14,.11);
}
const marquee=[.126,.16,.193,.224,.256,.286,.315];
function lanes(g,W,H,t,night){
 // Slow level swell along real marquee bulbs, no flashes and no effect on doors or movement.
 marquee.forEach((x,i)=>halo(g,W,H,x,.337,.015,'255,180,85',(night?.29:.20)+beat(t,-i*.42,.9)*.22));
 for(const [x,y] of [[.127,.218],[.147,.177],[.176,.154],[.205,.156],[.235,.181],[.255,.219]])halo(g,W,H,x,y,.012,'255,189,89',(night?.22:.14)+beat(t,x*22,.82)*.22);
 glass(g,W,H,t,[.424,.405,.157,.211],night?.28:.21,.59);
 for(let i=0;i<4;i++){
  const q=((t*.103+i*.27)%1+1)%1;
  leaf(g,W,H,.37+q*.49,.677+Math.sin(q*6+i)*.105,t*.63+i,.0035,i%2?'165,143,72':'184,123,55',(night?.35:.64)*Math.sin(Math.PI*q));
 }
}
function market(g,W,H,t,night){
 // Fridge and rear window are quite different materials. The case gleam stays inside the mint cabinet.
 halo(g,W,H,.783,.39,.035,'206,247,220',(night?.22:.13)+beat(t,.9,.75)*.10);
 glass(g,W,H,t,[.758,.287,.065,.184],night?.43:.36,.48);
 glass(g,W,H,t,[.304,.253,.426,.226],night?.095:.19,.26);
 const dx=Math.sin(t*.59)*.018;
 shape(g,W,H,[[.40+dx,.548],[.51+dx,.55],[.67+dx,.682],[.51+dx,.677]],rgba('255,225,164',(night?.025:.065)+beat(t,0,.48)*(night?.02:.07)));
 for(let i=0;i<4;i++){
  const q=((t*.125+i*.28)%1+1)%1;
  halo(g,W,H,.405+q*.24,.516+i*.039,.0045,'255,237,187',Math.sin(Math.PI*q)*(night?.36:.26),.83);
 }
}
function pachinko(g,W,H,t,night){
 // Decorative historic cabinet display only: stable colors, no triggering/results, no rapid flashing.
 const colors=['255,181,202','185,169,255','255,197,119'];
 const bulbs=[[.348,.275],[.373,.275],[.398,.275],[.421,.275],[.45,.275],[.474,.275],[.50,.275],[.525,.275],[.55,.275],[.574,.275],[.603,.275],[.624,.269],[.649,.276]];
 for(const [i,[x,y]] of bulbs.entries()){
  const a=(night?.28:.17)+beat(t,i*.33,.92)*.22;
  halo(g,W,H,x,y,.013,colors[i%3],a);
 }
 for(const [x,y,col] of [[.416,.174,colors[1]],[.619,.174,colors[0]],[.624,.381,colors[2]]])halo(g,W,H,x,y,.046,col,(night?.20:.093)+beat(t,x*7,.7)*.11);
 for(const [i,x] of [.376,.521,.614,.654].entries())halo(g,W,H,x,.62,.033,colors[i%3],(.04+beat(t,i*1.7,.83)*.08)*(night?1.32:1),2);
}
function reuse(g,W,H,t,night){
 // Gold tuning window, reflected light on glazed cups, tiny paper-dust specks in the lamplight.
 halo(g,W,H,.357,.434,.044,'255,178,74',(night?.28:.14)+beat(t,.3,.7)*.11,.71);
 const q=beat(t,0,.81),x=.335+q*.043;
 glass(g,W,H,t,[.318,.423,.079,.031],night?.50:.34,.20);
 g.strokeStyle=rgba('255,217,150',(night?.55:.34)*beat(t,1,.62));g.lineWidth=Math.max(1,W*.0011);
 g.beginPath();g.moveTo(x*W,.428*H);g.lineTo(x*W,.451*H);g.stroke();
 halo(g,W,H,.855,.325,.058,'255,196,116',(night?.28:.15)+beat(t,1,.72)*.09);
 glass(g,W,H,t,[.506,.38,.15,.09],night?.14:.23,.77);
 for(let i=0;i<5;i++){
  const s=((t*.09+i*.24)%1+1)%1;
  halo(g,W,H,.82+Math.sin(s*4+i)*.039,.382+s*.191,.004,'255,231,170',Math.sin(Math.PI*s)*.27);
 }
}
function office(g,W,H,t,night){
 // Blinds cast warm bands onto the tile where the illustrated window already projects its stripes.
 const dx=Math.sin(t*.49)*.017+Math.sin(t*.91)*.004;
 for(let i=0;i<7;i++){
  const x=.609+i*.026+dx, b=.594+i*.005;
  shape(g,W,H,[[x,b],[x+.014,b-.002],[x+.081,b+.075],[x+.060,b+.081]],rgba('255,220,151',(night?.022:.055)+beat(t,i*.60,.70)*(night?.04:.095)));
 }
 halo(g,W,H,.499,.147,.087,'255,232,185',(night?.20:.11)+beat(t,1,.53)*.035,.21);
 const x=.724+beat(t,.1,.72)*.009;
 halo(g,W,H,x,.403,.010,'255,194,135',night?.30:.23,.47);
 for(let i=0;i<5;i++){
  const q=((t*.085+i*.26)%1+1)%1;
  halo(g,W,H,.715+q*.219,.597+.045*Math.sin(q*4+i),.0028,'255,232,169',Math.sin(Math.PI*q)*(night?.24:.38));
 }
}
function home(g,W,H,t,night){
 if(night){
  halo(g,W,H,.770,.314,.068,'255,196,118',.20+beat(t,.2,.49)*.045);
  halo(g,W,H,.694,.557,.087,'255,194,117',.06+beat(t,.6,.49)*.014,.4);
  return;
 }
 for(let i=0;i<8;i++){
  const q=(t*.11+i*.197)%1;
  halo(g,W,H,.414+q*.18+Math.sin(t*.61+i)*.016,.503-q*.195+i*.007,.0031,'255,237,186',Math.sin(Math.PI*q)*.54);
 }
}
const painters={town,lanes,market,pachinko,reuse,office,home};
export function paintRoadLife(g,slug,W,H,t,{night=false}={}){
 const draw=Object.hasOwn(painters,slug)?painters[slug]:null;
 if(!draw||!Number.isFinite(t)||W<=0||H<=0)return;
 g.save();draw(g,W,H,t,night);g.restore();
}
