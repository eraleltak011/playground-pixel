// Two repeatable, independent neighborhood encounters. Fixture positions come
// from the room data in native Canvas coordinates, not from the walking grid.
const seasons=[
 {name:'春の桜',paper:'#f8dfcf',dark:'#674446',land:'#91a578',accent:'#d57e94'},
 {name:'夏の青もみじ',paper:'#f0ead5',dark:'#36584c',land:'#6d9b73',accent:'#497d6b'},
 {name:'秋の紅葉',paper:'#f3d8a9',dark:'#754f41',land:'#ba8650',accent:'#ac524b'},
 {name:'冬の雪見',paper:'#e5eaf2',dark:'#4b5e70',land:'#9cadb7',accent:'#fbf8f0'},
];
const events={
 hallway:{room:'hallway',spot:'postcards',label:'季節の絵はがきをめくる',duration:740},
 river:{room:'river',spot:'river-edge',label:'水辺を静かに眺める',duration:3300},
};
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>{n=clamp(n);return n*n*(3-2*n);};

export function createNeighborhoodEvents(){
 return {hallway:null,river:null};
}
export function eventNear(room,cell,map){
 const event=events[room];
 const at=event&&map?.spots?.find(s=>s.id===event.spot)?.at;
 if(!cell||!at||Math.abs(cell[0]-at[0])+Math.abs(cell[1]-at[1])>1)return null;
 return event;
}
export function playNeighborhoodEvent(state,event,ms){
 const room=event?.room;
 if(!Number.isFinite(ms)||!events[room]||event.spot!==events[room].spot)return '';
 const previous=state[room];
 if(room==='hallway'){
  const index=((previous?.index??-1)+1)%seasons.length;
  state.hallway={started:ms,index};
  return `「${seasons[index].name}」の絵はがき。小さな便りを一枚めくりました。`;
 }
 // Do not relaunch the birds while an encounter is already in progress.
 if(previous&&ms-previous.started<events.river.duration)return '水面を横切る鳥を、離れたところから見守っています。';
 state.river={started:ms,index:(previous?.index??-1)+1};
 return '川を静かに見ていると、遠くの水面から鳥たちが飛び立ちました。';
}
export function neighborhoodEventMoving(state,room,ms){
 const started=state?.[room]?.started;
 return Number.isFinite(started)&&ms>=started&&ms-started<=events[room]?.duration+35;
}

function roundedCard(g,color) {
 g.fillStyle=color;g.strokeStyle='#754c35';g.lineWidth=1.55;
 g.beginPath();g.moveTo(-32,-19);g.quadraticCurveTo(-32,-22,-28,-22);g.lineTo(28,-22);
 g.quadraticCurveTo(32,-22,32,-18);g.lineTo(32,18);g.quadraticCurveTo(32,22,28,22);
 g.lineTo(-28,22);g.quadraticCurveTo(-32,22,-32,18);g.closePath();g.fill();g.stroke();
}
function postcard(g,x,y,season,age,reduced,night) {
 const q=reduced?1:ease(age/700);
 g.save();g.translate(x,y-22-(1-q)*15);g.rotate(-.11+(1-q)*.45);g.scale(.78+.22*q,.42+.58*q);
 if(night)g.globalAlpha=.85;
 roundedCard(g,season.paper);
 g.fillStyle=season.land;g.beginPath();g.moveTo(-27,13);g.lineTo(-27,3);
 g.quadraticCurveTo(-8,-9,4,3);g.quadraticCurveTo(17,-6,27,5);g.lineTo(27,13);g.closePath();g.fill();
 g.fillStyle=season.dark;g.fillRect(-15,-3,2.2,16);
 for(let i=0;i<6;i++){
  const a=i*2.4;g.fillStyle=season.accent;g.beginPath();g.ellipse(-14+Math.cos(a)*6,-6+Math.sin(a)*5,3.4,2.7,a,0,7);g.fill();
 }
 g.strokeStyle=season.dark;g.lineWidth=.85;g.beginPath();g.moveTo(-24,16);g.lineTo(8,16);g.moveTo(11,16);g.lineTo(19,16);g.stroke();
 g.restore();
}
function drawBird(g,x,y,s,heading,wing,ink) {
 g.save();g.translate(x,y);g.scale(s*heading,s);g.fillStyle=ink;
 g.beginPath();g.moveTo(-9,1);g.quadraticCurveTo(-6,-2,-1,-2);g.quadraticCurveTo(2,-6,5,-3);g.lineTo(9,-2);
 g.lineTo(6,0);g.quadraticCurveTo(3,3,-3,3);g.closePath();g.fill();
 g.beginPath();g.moveTo(1,0);g.quadraticCurveTo(-4,wing*.91,-14,wing);
 g.quadraticCurveTo(-9,wing*.08,-3,2);g.closePath();g.fill();g.restore();
}
function waterbirds(g,x,y,age,index,reduced,night) {
 if(!reduced&&age>=events.river.duration)return;
 g.save();
 if(!reduced)g.globalAlpha=1-ease((age-2750)/550);
 const move=index%2?1:-1;
 const ink=night?'#253747':'#4c5660';
 for(let i=0;i<3;i++){
  const start=i*200;
  if(!reduced&&age<start)continue;
  const q=reduced?0:ease((age-start)/2650);
  const bx=x+move*(12*i+q*(89+i*14)),by=y-i*7-q*(39+i*3);
  const wing=reduced?-4:-7+8*Math.sin(age*.022+i*2);
  drawBird(g,bx,by,.89-i*.10,move,wing,ink);
 }
 g.restore();
}

export function paintNeighborhoodEvents(g,state,map,ms,{night=false,reduced=false,postcardAnchor=null}={}){
 const room=map?.id,ev=events[room],played=state?.[room];
 if(!ev||!played)return;
 const point=(room==='hallway'?postcardAnchor:null)??map.spots?.find(s=>s.id===ev.spot)?.fixture;
 if(!Array.isArray(point)||point.length!==2||point.some(n=>!Number.isFinite(n)))return;
 const age=Math.max(0,ms-played.started);
 if(room==='hallway')postcard(g,...point,seasons[played.index],age,reduced,night);
 if(room==='river')waterbirds(g,...point,Math.min(age,events.river.duration),played.index,reduced,night);
}
