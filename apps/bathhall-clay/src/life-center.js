// Anchors measured on each 1440×811 room plate; the whole effect scales to
// the room's world rect, so the same model works for both camera presets.
const W0=1440,H0=811,TAU=Math.PI*2;
const fract=x=>x-Math.floor(x);
const cue=(t,start,span,period)=>{
 const p=fract((t-start)/period)*period/span;
 return p<1?Math.sin(Math.PI*p)**2:0;
};
function trace(g,points){
 g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
}
function masked(g,points,paint){
 g.save();trace(g,points);g.clip();paint();g.restore();
}
function light(g,x,y,rx,ry,rgb,alpha){
 if(alpha<=.001)return;
 g.save();g.translate(x,y);g.scale(rx,ry);
 const c=g.createRadialGradient(0,0,0,0,0,1);
 c.addColorStop(0,'rgba('+rgb+','+alpha+')');
 c.addColorStop(.46,'rgba('+rgb+','+alpha*.46+')');
 c.addColorStop(1,'rgba('+rgb+',0)');
 g.fillStyle=c;g.fillRect(-1,-1,2,2);g.restore();
}
function band(g,x,y,w,h,tilt,alpha,rgb='255,240,211'){
 if(alpha<=.001)return;
 g.save();g.translate(x,y);g.rotate(tilt);
 const c=g.createLinearGradient(-w,0,w,0);
 c.addColorStop(0,'rgba('+rgb+',0)');
 c.addColorStop(.45,'rgba('+rgb+','+alpha*.38+')');
 c.addColorStop(.5,'rgba('+rgb+','+alpha+')');
 c.addColorStop(.56,'rgba('+rgb+','+alpha*.4+')');
 c.addColorStop(1,'rgba('+rgb+',0)');
 g.fillStyle=c;g.fillRect(-w,-h,w*2,h*2);g.restore();
}
const stationBoard=[[548,226],[778,226],[778,268],[548,268]];
const stationWindows=[[1151,222],[1373,179],[1373,429],[1147,393]];
function station(g,t,night){
 // An amber scan across the real departure digits, not a second timetable.
 const p=fract(t/5.1);
 masked(g,stationBoard,()=>{
  band(g,545+p*252,248,25,32,.07,.24*Math.sin(Math.PI*p)**2,'255,191,91');
  for(const [i,y] of [236,248,261].entries()){
   const a=cue(t,i*.62,.58,5.1);
   light(g,746,y,5,4,'255,207,126',.58*a);
  }
 });
 const q=fract((t+1.4)/8.7);
 masked(g,stationWindows,()=>{
  band(g,1160+221*q,306,30,213,.27,(night?.17:.1)*Math.sin(Math.PI*q));
 });
}
const pastryGlass=[[65,469],[309,439],[364,443],[374,496],[374,540],[312,571],[65,574]];
const sweetsGlass=[[323,371],[478,366],[487,430],[371,447],[325,427]];
function foods(g,t,night){
 // Showcases are closed; what moves is their soft glass reflection.
 const q=fract(t/6.8),a=(night?.33:.28)*Math.sin(Math.PI*q)**2;
 masked(g,pastryGlass,()=>{
  band(g,43+366*q,515,32,195,.39,a);
  band(g,59+366*q,515,9,195,.39,a*.34);
 });
 const z=fract((t+2.6)/8.9);
 masked(g,sweetsGlass,()=>band(g,313+205*z,412,20,120,-.27,.19*Math.sin(Math.PI*z)));
 light(g,163,245,16,12,'255,225,156',.10+.12*cue(t,1,3.4,7));
}
const mirror=[[1169,266],[1190,266],[1208,278],[1216,321],[1207,481],[1194,505],[1170,510],[1153,495],[1146,460],[1150,316],[1156,283]];
function styling(g,t,night){
 // A sightline catches the oval fitting-room mirror and the atrium rail.
 const q=fract((t+.55)/7);
 masked(g,mirror,()=>{
  band(g,1130+105*q,380,29,150,.47,(night?.35:.27)*Math.sin(Math.PI*q)**2);
  band(g,1152+105*q,380,9,145,.47,.09*Math.sin(Math.PI*q)**2);
 });
 const z=fract(t/9.8);
 light(g,540+268*z,388,33,3,'255,217,143',.26*Math.sin(Math.PI*z)**2);
}
function books(g,t,night){
 // Steam is anchored to the espresso cups, so it rises from the counter, not
 // the coffee emblem painted on the wall. Separate puffs trail to the left.
 for(let i=0;i<5;i++){
  const q=fract(t*.44+i*.211),x=1093-11*q+Math.sin(q*TAU+i)*5,y=384-q*49;
  light(g,x,y,2.3+q*11,4.5+q*14,'255,245,220',(.19+.04*Number(night))*Math.sin(Math.PI*q));
 }
 const z=fract((t+.5)/11.5);
 masked(g,[[1260,469],[1372,510],[1372,632],[1128,631],[1067,582]],()=>{
  band(g,1068+292*z,570,56,127,-.53,(night?.045:.125)*Math.sin(Math.PI*z)**2,'255,229,173');
 });
}
const busDeck=[[235,512],[1289,521],[1326,554],[1346,605],[112,605],[173,564]];
function bus(g,t,night){
 // A traveling stripe of sun on the *interior floor*. Do not duplicate the
 // actual scenic windows, which already have independent parallax.
 const q=fract(t/7.5),a=(night?.105:.19)*Math.sin(Math.PI*q)**2;
 masked(g,busDeck,()=>{
  const x=206+1087*q;
  band(g,x,560,61,65,.54,a,'255,219,157');
  band(g,x+41,560,17,65,.54,a*.44,'255,219,157');
 });
 const a2=.08+.12*cue(t,.3,2.7,7.5);
 light(g,360,91,43,13,'255,220,155',a2);light(g,712,90,41,12,'255,220,155',a2*.7);
 light(g,1047,91,40,12,'255,220,155',a2*.5);
}
const painters=Object.freeze({'mall-food':foods,'mall-style':styling,'mall-books':books,station,bus});
export function paintCenterLife(g,slug,W,H,t,{night=false}={}){
 if(!Object.hasOwn(painters,slug)||!Number.isFinite(t)||!(W>0&&H>0))return;
 g.save();g.scale(W/W0,H/H0);
 painters[slug](g,t,night);
 g.restore();
}
