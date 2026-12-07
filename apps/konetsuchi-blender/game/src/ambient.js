import {blenderAmbient} from './blender-art.js';
// Soundless, local animation. Composite soft masks from the original plates;
// room geometry, tile picking and the visitor are not displaced.
const S=Math.sin, C=Math.cos, PI=Math.PI, TAU=2*PI;
const unit=(n)=>((n%1)+1)%1;
const style={
 bath:{
  rocks:[[.183,.141,.134,.212,6.4,.1],[.400,.156,.182,.178,4,1.2],[.616,.157,.095,.162,3.2,2.4]],
  lamps:[[.098,.343,.041],[.884,.345,.04],[.953,.419,.036]],
  wind:{source:[.255,.19],wide:.48,fall:.122,n:8,ink:['#ffe9bd','#f4c6a7','#e7c78e'],clip:[.2,.139,.586,.213],scale:.73},
  steam:[[.135,.388,.067,.137],[.711,.385,.067,.101]]
 },
 changing:{
  rocks:[[.326,.148,.149,.240,9.8,.1],[.495,.145,.139,.244,8.7,2],[.641,.144,.109,.245,7.6,2.9],[.557,.710,.071,.194,5.4,1.4]],
  lamps:[[.098,.343,.045],[.884,.342,.047],[.945,.384,.037]],
  panes:[
   [.263,.143,.095,.226],[.365,.143,.126,.235],[.501,.143,.121,.235],[.632,.144,.098,.226]
  ],
  reeds:[[.361,.173,.084,.188,-.25],[.451,.166,.069,.197,1.25],[.617,.143,.085,.235,2.12],[.703,.151,.067,.205,3.1]]
 },
 lounge:{
  rocks:[[.285,.154,.126,.209,4.9,.7],[.445,.151,.141,.224,5.4,1.9],[.608,.155,.080,.231,4.1,2.5]],
  lamps:[[.097,.344,.046],[.889,.345,.039],[.747,.374,.045]],
  steam:[[.286,.425,.026,.066]],
  shafts:[[.36,.404,.062,.260,.061],[.562,.399,.073,.291,.079],[.680,.399,.042,.223,.041]],
  wind:{source:[.34,.39],wide:.37,fall:.171,n:10,ink:['#fff0aa','#ffe3a6'],clip:[.28,.378,.47,.33],scale:.35}
 },
 sauna:{
  rocks:[[.125,.239,.110,.190,7.8,.1],[.143,.285,.082,.143,4.5,1.7]],
  lamps:[[.076,.382,.063],[.924,.380,.063],[.492,.513,.036]],
  steam:[[.167,.431,.045,.108]]
 },
 shop:{
  rocks:[[.277,.222,.145,.165,3.2,.4],[.463,.227,.168,.14,3.1,2.6]],
  lamps:[[.206,.196,.037],[.893,.251,.057],[.945,.383,.052],[.827,.408,.039]],
  wind:{source:[.31,.36],wide:.39,fall:.162,n:6,ink:['#ffe4ac','#f4bf86'],clip:[.23,.31,.57,.30],scale:.38}
 },
 outdoor:{
  rocks:[],
  lamps:[[.075,.351,.054],[.360,.326,.039],[.654,.347,.034],[.905,.347,.039],[.958,.341,.044]],
  steam:[[.187,.438,.109,.175],[.333,.427,.074,.131]],
  wind:{source:[.151,.154],wide:.568,fall:.56,n:23,ink:['#ffc4b5','#f5a18f','#ffe9ce','#dc8e76'],scale:1.15}
 }
};
Object.assign(style,blenderAmbient); // Blender rooms: no painted-plate patches, lamps from the scene
function patch(image,W,H,[x,y,w,h,amplitude,phase]){
 const px=Math.round(x*W),py=Math.round(y*H),pw=Math.round(w*W),ph=Math.round(h*H);
 const c=document.createElement('canvas');c.width=pw;c.height=ph;const g=c.getContext('2d');
 g.drawImage(image,px,py,pw,ph,0,0,pw,ph);
 g.globalCompositeOperation='destination-in';g.save();g.translate(pw/2,ph/2);g.scale(pw*.5,ph*.5);
 const fade=g.createRadialGradient(0,0,.24,0,0,1);fade.addColorStop(0,'#fff');fade.addColorStop(.72,'#fff');fade.addColorStop(1,'#fff0');
 g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore();
 return {c,px,py,pw,ph,amplitude,phase};
}
export function prepareAmbient(image,slug,W,H){
 const s=style[slug];return s?{s,layers:s.rocks.map(p=>patch(image,W,H,p))}:null;
}
function rock(g,{c,px,py,pw,ph,amplitude,phase},t){
 const sway=amplitude*(S(t*1.28+phase)*.76+S(t*.49+phase*1.7)*.35);
 const dy=C(t*1.1+phase)*Math.abs(amplitude)*.17;
 for(let i=0;i<11;i++){
  const from=Math.round(i*ph/11),end=Math.round((i+1)*ph/11),top=1-i/11;
  g.drawImage(c,0,from,pw,end-from,px+sway*(.16+top*.93),py+from+dy,pw,end-from);
 }
}
function lit(g,x,y,r,alpha){
 const a=g.createRadialGradient(x,y,0,x,y,r);
 a.addColorStop(0,'rgba(255,221,160,'+alpha+')');a.addColorStop(.36,'rgba(255,191,106,'+alpha*.45+')');a.addColorStop(1,'rgba(255,190,102,0)');
 g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r);
}
function floaters(g,w,W,H,t){
 const [sx,sy]=w.source,[cx,cy,cw,ch]=w.clip??[0,0,1,1];
 g.save();g.beginPath();g.rect(cx*W,cy*H,cw*W,ch*H);g.clip();
 for(let i=0;i<w.n;i++){
  const v=unit((i+1)*.618+t/(5.9+i%5*.9)),dx=unit(i*.3819),dy=unit(i*.7241),a=Math.min(.83,(Math.sin(v*PI))*.82);
  const x=(sx+dx*w.wide*.35+v*w.wide*.71+S(t*2.05+i)*(0.012+dy*.019))*W;
  const y=(sy-.076*dy+v*w.fall+S(t*2+i)*.018)*H;
  const n=(2.1+dy*3.4)*w.scale;
  g.save();g.translate(x,y);g.rotate(t*.81+i*2.77+S(t*1.85+i)*.65);g.globalAlpha=a;
  g.fillStyle=w.ink[i%w.ink.length];g.beginPath();g.moveTo(-n,0);g.bezierCurveTo(-n*.53,-n*.86,n*.69,-n*.68,n,0);g.quadraticCurveTo(n*.25,n*.82,-n,0);g.fill();g.restore();
 }
 g.restore();
}
function vapour(g,points,W,H,t){
 for(const [u,v,rs,hs] of points){
  for(let i=0;i<6;i++){
   const p=unit(t/(3.4+i%3*.53)+i*.213),x=(u+S(p*5.6+i)*rs*.26+p*.052)*W,y=(v-p*hs)*H;
   const rx=rs*W*(.18+p*.5),ry=hs*H*(.16+p*.31);
   g.save();g.translate(x,y);g.scale(rx,ry);
   const a=g.createRadialGradient(0,0,0,0,0,1);
   const softness=S(p*PI)*(.17+(i%3)*.022);a.addColorStop(0,'rgba(255,240,215,'+softness+')');a.addColorStop(.55,'rgba(255,233,208,'+softness*.57+')');a.addColorStop(1,'#fff0');
   g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
  }
 }
}
function reedShadows(g,s,W,H,t){
 g.save();g.beginPath();
 for(const [x,y,w,h] of s.panes)g.rect(x*W,y*H,w*W,h*H);
 g.clip();g.globalCompositeOperation='multiply';g.lineCap='round';
 for(const [x,y,w,h,phase] of s.reeds){
  const d=S(t*1.03+phase)*.035+S(t*.51+phase)*.015;
  const pt=(j)=>[(x+j*(w+d))*W,(y+j*h)*H];
  g.strokeStyle='rgba(101,80,29,.2)';g.lineWidth=2.0;
  g.beginPath();g.moveTo(...pt(0));g.quadraticCurveTo(...pt(.4),...pt(1));g.stroke();
  for(let i=0;i<5;i++){
   const [u,v]=pt(.16+i*.14),dir=i%2?1:-1,f=11+Math.abs(S(t*1.03+i+phase))*12;
   g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+dir*f*.72,v-f*.31,u+dir*f,v+f*.38);
   g.lineWidth=2.1;g.stroke();
  }
 }
 g.restore();
}
function sunlight(g,W,H,shafts,t){
 g.save();g.globalCompositeOperation='screen';
 for(const [x,y,w,h,slope] of shafts){
  const shift=S(t*.49+x*12)*.036;
  const a=g.createLinearGradient(0,y*H,0,(y+h)*H);
  a.addColorStop(0,'rgba(255,227,149,0)');
  a.addColorStop(.4,'rgba(255,224,141,'+(.11+.04*S(t*.96+x*9))+')');a.addColorStop(1,'rgba(255,223,146,0)');
  g.fillStyle=a;g.beginPath();
  g.moveTo(x*W,y*H);g.lineTo((x+w)*W,y*H);
  g.lineTo((x+w+slope+shift)*W,(y+h)*H);g.lineTo((x+slope+shift)*W,(y+h)*H);g.closePath();g.fill();
 }
 g.restore();
}
export function paintAmbient(g,ambient,W,H,t,night=false){
 if(!ambient)return;
 const {s,layers}=ambient;
 for(const layer of layers)rock(g,layer,t);
 if(s.reeds)reedShadows(g,s,W,H,t);
 if(s.shafts&&!night)sunlight(g,W,H,s.shafts,t);
 g.save();g.globalCompositeOperation='screen';
 for(const [i,[x,y,r]] of s.lamps.entries()){
  const flicker=.15+.044*S(t*2.1+i*2.31)+.027*S(t*3.9+i*.59)+.018*S(t*1.14+i);
  lit(g,x*W,y*H,r*W,flicker*(night?1.36:1));
 }
 g.restore();
 if(s.steam)vapour(g,s.steam,W,H,t);
 if(s.wind)floaters(g,s.wind,W,H,t);
}
