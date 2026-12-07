const FIXED={
 large:[[.197,.531,12],[.255,.505,12],[.324,.454,11],[.311,.556,14]],
 small:[[.666,.419,8],[.724,.42,9]]
};
const EXTRA={
 large:[[.345,.491,12],[.272,.564,12],[.29,.464,11]],
 small:[[.697,.434,8],[.749,.414,8]]
};
export const YUZU_LIMITS=Object.freeze(Object.fromEntries(Object.entries(EXTRA).map(([id,v])=>[id,v.length])));
export function yuzuEnabled(search){return new URLSearchParams(search).get('season')==='yuzu';}
export function floatYuzu(counts,pool){
 if(!Object.hasOwn(YUZU_LIMITS,pool)||(counts[pool]??0)>=YUZU_LIMITS[pool])return false;
 counts[pool]=(counts[pool]??0)+1;return true;
}
export function afloat(pool,count,t=0,{motion=true}={}){
 if(!Object.hasOwn(FIXED,pool))return [];
 return [...FIXED[pool],...EXTRA[pool].slice(0,count||0)].map(([x,y,r],i)=>{
  const phase=1.86*i,ts=motion?t:0;
  return {x:x+(motion?.006*Math.sin(ts*.8+phase):0),y:y+(motion?.0037*Math.cos(ts*1.34+phase):0),r,angle:motion?.17*Math.sin(ts*.95+phase):0};
 });
}
const VOICES={
 keeper:'今日は柚子湯だ。のれんの先の大浴場まで、いい香りがしてるぞ。',
 grocer:'今朝、香りがいいところをひと箱、しずさんに取り置きしたの。今日はこね土の湯が柚子湯だって。',
 senpai:'スーパーの三浦さんが届けてくれた柚子だよ。湯船に浮かべると、香りも一緒にふわっと広がるね。',
 shopkeeper:'三浦さんの柚子ね、少し残して大浴場の縁に置いといたよ。よかったらひとつ浮かべておいで。'
};
export const winterLine=(enabled,id)=>enabled&&Object.hasOwn(VOICES,id)?VOICES[id]:'';

function oval(g,x,y,rx,ry){
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);
}
function fruit(g,x,y,r,angle,night){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r);
 const tone=g.createRadialGradient(-.38,-.48,.06,.08,.06,1.2);
 tone.addColorStop(0,night?'#eabb67':'#ffdf76');
 tone.addColorStop(.43,night?'#cd892d':'#edaa28');
 tone.addColorStop(1,night?'#936225':'#a76325');
 g.fillStyle=tone;g.strokeStyle=night?'#825725':'#946027';g.lineWidth=.07;
 g.beginPath();g.moveTo(-.96,.18);g.bezierCurveTo(-1.10,-.42,-.73,-.82,-.34,-.87);
 g.bezierCurveTo(.01,-1.05,.57,-.87,.83,-.6);g.bezierCurveTo(1.1,-.33,1.01,.12,.93,.37);
 g.bezierCurveTo(.75,.78,.22,.89,-.11,.84);g.bezierCurveTo(-.52,.88,-.92,.54,-.96,.18);g.fill();g.stroke();
 for(let i=0;i<10;i++){
  const a=i*2.4,rr=.2+(i%4)*.16;
  g.fillStyle=i%3?'rgba(117,70,16,.34)':'rgba(255,234,153,.59)';
  oval(g,Math.sin(a)*rr,Math.cos(a)*rr*.8,.039,.032);g.fill();
 }
 g.fillStyle='#6c6b35';oval(g,.15,-.76,.16,.095);g.fill();
 if(r>9){
  g.fillStyle=night?'#788454':'#718e48';g.beginPath();g.moveTo(.13,-.77);
  g.quadraticCurveTo(.32,-1.14,.68,-1.03);g.quadraticCurveTo(.63,-.74,.13,-.77);g.fill();
 }
 g.restore();
}
function board(g,W,H,night){
 g.save();g.translate(.695*W,.54*H);g.rotate(-.045);
 g.fillStyle='#422b236d';oval(g,0,4,54,9);g.fill();
 g.lineCap='round';g.strokeStyle='#784935';g.lineWidth=8;g.beginPath();g.moveTo(-34,-8);g.lineTo(-38,6);g.moveTo(37,-7);g.lineTo(40,6);g.stroke();
 g.fillStyle=night?'#684235':'#86533c';g.beginPath();g.roundRect(-45,-112,90,112,5);g.fill();
 g.fillStyle=night?'#dcb382':'#f7dba3';g.beginPath();g.roundRect(-39,-106,78,97,3);g.fill();
 for(let i=0;i<8;i++){
  g.fillStyle=i%2?'#b1886234':'#fff1c24a';g.fillRect(-36,-102+i*11,71,1);
 }
 g.fillStyle='#5e3b2a';g.textAlign='center';g.textBaseline='middle';
 g.font='bold 20px "Yu Mincho","Hiragino Mincho ProN",serif';g.fillText('今日は',0,-83);
 g.font='bold 24px "Yu Mincho","Hiragino Mincho ProN",serif';g.fillText('柚子湯',0,-52);
 fruit(g,0,-24,7,.2,night);g.restore();
}
function crate(g,W,H,night){
 g.save();g.translate(.703*W,.577*H);g.rotate(.035);
 g.fillStyle='rgba(79,49,33,.43)';oval(g,0,10,49,11);g.fill();
 g.fillStyle=night?'#74513b':'#9a6440';g.fillRect(-40,-13,80,23);
 g.fillStyle=night?'#5b3e2d':'#6c4a32';oval(g,0,-15,41,15);g.fill();
 for(const [x,y,r,a] of [[-20,-16,10,-.27],[-3,-23,11,.3],[18,-17,11,.4],[-2,-11,11,.14]])fruit(g,x,y,r,a,night);
 g.fillStyle=night?'#9c6b43':'#bc8955';g.fillRect(-40,-7,80,16);
 g.fillStyle='#e6c996';g.fillRect(-13,-5,26,12);g.fillStyle='#583a29';g.textAlign='center';g.textBaseline='middle';g.font='bold 8px serif';g.fillText('ゆず',0,1);
 g.restore();
}
export function paintYuzuSeason(g,room,map,W,H,{t=0,motion=true,night=false,counts={}}={}){
 if(room==='entry')return board(g,W,H,night);
 if(room==='market')return crate(g,W,H,night);
 if(room!=='bath')return;
 for(const pool of map.water){
  const points=afloat(pool.id,counts[pool.id],t,{motion});
  if(!points.length)continue;
  g.save();g.beginPath();
  pool.edge.forEach(([x,y],i)=>i?g.lineTo(x*W,y*H):g.moveTo(x*W,y*H));
  g.closePath();g.clip();
  for(const p of points.sort((a,b)=>a.y-b.y)){
   const x=p.x*W,y=p.y*H,r=p.r*W/1440;
   oval(g,x,y+r*.46,r*1.19,r*.38);g.fillStyle='rgba(43,63,47,.29)';g.fill();
   oval(g,x,y+r*.38,r*1.42,r*.46);g.strokeStyle=night?'rgba(240,203,141,.32)':'rgba(255,238,185,.62)';g.lineWidth=1.1;g.stroke();
   fruit(g,x,y,r,p.angle,night);
  }
  g.restore();
 }
}
