import {bakeFloor,drawShadow,drawProp,drawVisitor,reflectStage,paintLight,rect} from './club-art.mjs';
const canvas=document.querySelector('#map'),ctx=canvas.getContext('2d');
const zone=document.querySelector('#zone'),note=document.querySelector('#note'),lightsButton=document.querySelector('#lights');
const zoomButton=document.querySelector('#zoom'), reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const spriteNames=['dj','speakers','backdrop','visitor'],sprites={};
let camera={x:0,y:0,k:1},zoom=false,stageFocus=false,direction=[0,-1];
const keys=new Set(), touches=new Map(), controls={up:['arrowup','w'],left:['arrowleft','a'],down:['arrowdown','s'],right:['arrowright','d']};
let map, floor, player, lightMode=false, route=[], chosen=null, previous=0, walking=0;
const dist=(x,y,a,b)=>Math.hypot(x-a,y-b);
const tile=(x,y)=>map.tiles[y]?.[x]??'#';
const solid=(x,y)=>map.solid.includes(tile(x,y));
const canStand=(x,y)=>![[.28,.23],[-.28,.23],[.28,-.23],[-.28,-.23]].some(([a,b])=>solid(Math.floor(x+a),Math.floor(y+b)));
const move=(x,y)=>{
  if(canStand(player.x+x,player.y)) player.x+=x;
  if(canStand(player.x,player.y+y)) player.y+=y;
};
function pathTo(x,y){
  const sx=Math.floor(player.x),sy=Math.floor(player.y),w=map.width;
  if(solid(x,y))return [];
  const goal=y*w+x,start=sy*w+sx,prev=new Int32Array(w*map.height).fill(-1),queue=[start]; prev[start]=start;
  for(let i=0;i<queue.length;i++){
    const curr=queue[i],cx=curr%w,cy=Math.floor(curr/w);if(curr===goal)break;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=cx+dx,ny=cy+dy,n=ny*w+nx;
      if(!solid(nx,ny)&&prev[n]===-1){prev[n]=curr;queue.push(n);}
    }
  }
  if(prev[goal]===-1)return [];
  const points=[];for(let n=goal;n!==start;n=prev[n])points.unshift([n%w+.5,Math.floor(n/w)+.5]);
  return [[sx+.5,sy+.5],...points];
}
function makeFloor(){
  const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
  const g=out.getContext('2d');bakeFloor(g,map);
  for(const p of map.props) drawShadow(g,p);
  reflectStage(g,map.props,sprites);
  return out;
}
function loadArt(){
  for(const kind of spriteNames){
    const img=new Image();
    img.onload=()=>{if(kind==='visitor'&&(img.width!==96||img.height!==128))return;sprites[kind]=img;canvas.dataset.loadedSprites=String(Object.keys(sprites).length);if(floor&&(kind==='dj'||kind==='speakers'))floor=makeFloor();};
    img.src='./art/'+kind+'.png';
  }
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function setCamera(){
  const k=zoom?(stageFocus?1.75:1.68):1,lookAhead=stageFocus?47:0;
  camera={k,x:Math.round(clamp(player.x*16-canvas.width/(2*k),0,canvas.width*(1-1/k))),y:Math.round(clamp(player.y*16-canvas.height/(2*k)-lookAhead,0,canvas.height*(1-1/k)))};
}
function label(r){
  const x=r.at[0]*16+8,y=r.at[1]*16+8,exit=r.id.startsWith('exit-');ctx.font='bold 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const aliases={'stage':'DJ STAGE','dance':'DANCE FLOOR','entry':'ENTRY','edge-w':'VIEWING','edge-e':'VIEWING','exit-e':'EXIT','exit-w':'EXIT'};
  const title=ctx.measureText(r.label).width<r.label.length*4?aliases[r.id]:r.label;
  const w=Math.ceil(ctx.measureText(title).width)+10;
  if((x-w/2-camera.x)*camera.k<0||(x+w/2-camera.x)*camera.k>canvas.width||(y-7-camera.y)*camera.k<0||(y+7-camera.y)*camera.k>canvas.height)return;
  rect(ctx,x-w/2,y-7,w,14,exit?'#103b31':'#1c1027');
  ctx.strokeStyle=exit?'#72eeba':'#623968';ctx.lineWidth=1;ctx.strokeRect(Math.round(x-w/2)+.5,y-6.5,w-1,13);
  ctx.fillStyle=exit?'#adffdb':'#fff0fa';ctx.fillText(title,x,y+.5);
}
function draw(time){
  ctx.globalCompositeOperation='source-over';ctx.imageSmoothingEnabled=false;
  setCamera();ctx.save();ctx.scale(camera.k,camera.k);ctx.translate(-camera.x,-camera.y);
  ctx.drawImage(floor,0,0);
  let dressed=false;
  for(const p of map.props){
    if(!dressed&&p.at[1]>player.y){
      drawVisitor(ctx,player,time,walking,direction,sprites.visitor);dressed=true;
    }
    drawProp(ctx,p,sprites);
  }
  if(!dressed)drawVisitor(ctx,player,time,walking,direction,sprites.visitor);
  paintLight(ctx,map,time,lightMode,reduceMotion.matches);
  map.rooms.forEach(label);
  if(chosen){
    ctx.strokeStyle='#f2e5f2';ctx.lineWidth=1;ctx.setLineDash([2,2]);ctx.strokeRect(chosen[0]*16+4,chosen[1]*16+4,8,8);ctx.setLineDash([]);
  }
  const px=Math.round(player.x*16),py=Math.round(player.y*16);
  rect(ctx,px,py-17,1,3,'#fff3de');rect(ctx,px-1,py-16,3,1,'#fff3de');
  ctx.restore();
  canvas.dataset.x=player.x.toFixed(2);canvas.dataset.y=player.y.toFixed(2);canvas.dataset.zoom=String(camera.k);
}
function updateRoom(){
  if(!map)return;
  const nearest=map.rooms.reduce((a,r)=>dist(player.x,player.y,r.at[0]+.5,r.at[1]+.5)<dist(player.x,player.y,a.at[0]+.5,a.at[1]+.5)?r:a,map.rooms[0]);
  if(zone.textContent!==nearest.label)zone.textContent=nearest.label;
  if(note.textContent!==nearest.note)note.textContent=nearest.note;
}
function loop(time){
  const dt=previous?Math.min((time-previous)/1000,.038):0;previous=time;
  const pressed=dir=>[...touches.values()].includes(dir)||controls[dir].some(k=>keys.has(k));
  let dx=Number(pressed('right'))-Number(pressed('left')),dy=Number(pressed('down'))-Number(pressed('up'));
  if(dx||dy){route=[];chosen=null;}else if(route.length){
    const [x,y]=route[0];dx=x-player.x;dy=y-player.y;
    if(Math.hypot(dx,dy)<.08){route.shift();dx=dy=0;if(!route.length)chosen=null;}
  }
  walking=Math.hypot(dx,dy);
  if(walking){direction=[Math.sign(dx),Math.sign(dy)];const d=Math.min(5.5*dt,route.length?walking:Infinity);move(dx*d/walking,dy*d/walking);}
  updateRoom();draw(time);requestAnimationFrame(loop);
}
addEventListener('keydown',e=>{
  if(Object.values(controls).flat().includes(e.key.toLowerCase())&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();keys.add(e.key.toLowerCase());}
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>{keys.clear();touches.clear();});
const nudge=dir=>{
  if(!map||!player)return;
  const step={up:[0,-.28],down:[0,.28],left:[-.28,0],right:[.28,0]}[dir];
  route=[];chosen=null;move(...step);
};
for(const b of document.querySelectorAll('[data-dir]')){
  b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.dir);nudge(b.dataset.dir);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>touches.delete(e.pointerId));
  b.addEventListener('click',e=>{
    if(!map||e.detail!==0||e.pointerType)return;
    nudge(b.dataset.dir);
  });
}
canvas.addEventListener('pointerdown',e=>{
  if(!map)return;
  const b=canvas.getBoundingClientRect(), scale=Math.min(b.width/canvas.width,b.height/canvas.height);
  const x=Math.floor(((e.clientX-b.left-(b.width-canvas.width*scale)/2)/(scale*camera.k)+camera.x)/16),y=Math.floor(((e.clientY-b.top-(b.height-canvas.height*scale)/2)/(scale*camera.k)+camera.y)/16);
  if(!solid(x,y)){route=pathTo(x,y);chosen=route.length?[x,y]:null;}
});
lightsButton.addEventListener('click',()=>{
  lightMode=!lightMode;lightsButton.setAttribute('aria-pressed',String(lightMode));lightsButton.textContent=lightMode?'営業灯に切替':'点検灯に切替';
});
function updateZoom(){
  zoomButton.setAttribute('aria-pressed',String(zoom));zoomButton.textContent=zoom?'全体を見る':'近くで見る';
  if(player)setCamera();
}
zoomButton.addEventListener('click',()=>{zoom=!zoom;stageFocus=false;updateZoom();});
document.querySelector('#stage').addEventListener('click',()=>{
  if(!map||!player||!canStand(...map.viewpoint))return;
  [player.x,player.y]=map.viewpoint;route=[];chosen=null;keys.clear();touches.clear();
  direction=[0,-1];zoom=true;stageFocus=true;updateZoom();
});
document.querySelector('#reset').addEventListener('click',()=>{
  if(!map)return;
  [player.x,player.y]=map.spawn;route=[];chosen=null;keys.clear();touches.clear();direction=[0,-1];zoom=false;stageFocus=false;updateZoom();
});
try{
  const res=await fetch('./map.json');
  if(!res.ok)throw new Error('Map HTTP '+res.status);
  map=await res.json();
  if(map.tileSize!==16||map.tiles.length!==map.height||map.tiles.some(row=>row.length!==map.width)||!canStand(...map.spawn)||!canStand(...map.viewpoint))throw new Error('Invalid map geometry');
  canvas.width=map.width*map.tileSize;canvas.height=map.height*map.tileSize;
  map.props.sort((a,b)=>a.at[1]-b.at[1]);loadArt();
  player={x:map.spawn[0],y:map.spawn[1]};floor=makeFloor();requestAnimationFrame(loop);
}catch(e){note.textContent='マップを読み込めません。HTTPサーバー経由で開いてください。';console.error(e);}
