const bus={id:'bus-stop',label:'時刻表を見る'};
const vending={id:'vending',label:'自販機のボタンを押す'};
export const createRoadside=()=>({timetable:false,vendAt:-Infinity,cider:false});
export function roadsideAt(map,cell){
 if(map?.id!=='town'||!cell)return null;
 for(const p of [bus,vending]){
  const at=map.spots.find(s=>s.id===p.id)?.at;
  if(at&&Math.abs(cell[0]-at[0])+Math.abs(cell[1]-at[1])<=1)return p;
 }
 return null;
}
export function roadmapAction(state,p,now){
 if(p?.id==='bus-stop'){state.timetable=true;return '町内循環バスの時刻表を開いた。';}
 if(p?.id==='vending'&&Number.isFinite(now)){
  if(now-state.vendAt<900)return '';
  state.cider=true;state.vendAt=now;return 'コトン。冷たいラムネが出てきた。';
 }
 return '';
}
export function roadsideMoving(state,ms){return ms>=state.vendAt&&ms-state.vendAt<1240;}
export const busStops=[['役場・駅前','7:42','12:18','16:53'],['川沿い・田んぼ口','8:09','13:36','17:24']];
function strokeEllipse(g,x,y,rx,ry,c){g.strokeStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*Math.PI);g.stroke();}
export function paintVendor(g,state,fixture,ms,{reduced=false}={}){
 if(!fixture||!roadsideMoving(state,ms))return;
 const q=(ms-state.vendAt)/1240, [x,y]=fixture, fade=Math.min(1,(1-q)*3);
 g.save();
 g.globalAlpha=fade*.85;g.lineWidth=2;
 const r=4+(reduced?9:Math.min(1,q*2)*17);
 strokeEllipse(g,x,y-16,r,r*.76,'#fff3aa');
 const h=g.createRadialGradient(x,y-12,1,x,y-12,23);
 h.addColorStop(0,'#fff5beaa');h.addColorStop(1,'#fff5be00');g.fillStyle=h;g.fillRect(x-23,y-35,46,46);
 g.restore();
}
export function paintRamune(g,px,py,size,face){
 g.save();g.translate(px+(face==='left'?-1:1)*size*.25,py-size*.19);const scale=size/150;g.scale(scale,scale);
 g.fillStyle='#336464';g.beginPath();g.roundRect(-3,-7,7,15,2);g.fill();
 g.fillStyle='#81b3a5';g.beginPath();g.roundRect(-2,-6,5,12,1.5);g.fill();
 g.fillStyle='#b9d8c6';g.fillRect(-2,-2,5,4);g.fillStyle='#e7eee2';g.fillRect(-2,-8,5,2);g.fillRect(-1,-1,1,4);g.restore();
}

export function paintBusSign(g,night){
 g.save();g.translate(798,204);
 g.fillStyle=night?'#83454b':'#bc6763';g.beginPath();g.ellipse(0,0,16,16,0,0,Math.PI*2);g.fill();
 g.fillStyle=night?'#e5c28d':'#fff0cb';g.beginPath();g.roundRect(-11,-7,22,14,3);g.fill();
 g.fillStyle=night?'#595465':'#665d55';g.fillRect(-8,-4,8,5);g.fillRect(2,-4,6,5);
 g.fillStyle='#3e352d';g.beginPath();g.arc(-6,7,2.3,0,Math.PI*2);g.arc(6,7,2.3,0,Math.PI*2);g.fill();g.restore();
}
