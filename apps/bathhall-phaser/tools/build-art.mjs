// Frozen background art based on the Canvas prototype. Build-time only.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const target=new URL('../public/render/', import.meta.url);
const m=JSON.parse(await readFile(new URL('../public/map.json',import.meta.url),'utf8'));
const T=m.grid.tileSize,W=m.grid.width*T,H=m.grid.height*T;
const washAsset=await loadImage(new URL('../public/art/wash.webp',import.meta.url).pathname);
let night=false;
await mkdir(target,{recursive:true});
const inside=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
const mod=(a,b)=>((a%b)+b)%b;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const rnd=(x,y)=>((Math.imul(x|0,73856093)^Math.imul(y|0,19349663))>>>0);
function rect(g,col,x,y,w,h){if(w<=0||h<=0)return;g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function polygon(g,col,pts){g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](Math.round(x),Math.round(y)));g.closePath();g.fillStyle=col;g.fill()}
function rule(g,text,x,y,size=11){
  g.font='700 '+size+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(text).width+14;rect(g,'#172e34e8',x-w/2,y-8,w,16);rect(g,'#678786',x-w/2,y+7,w,1);g.fillStyle='#f0e6cd';g.fillText(text,x,y+.5);
}
function flecks(g,colors,x,y,w,h,count,n){
  if(w<1||h<1)return;
  for(let i=0;i<count;i++){const v=rnd(i+n,n+i*7);rect(g,colors[i%colors.length],x+v%w,y+Math.floor(v/173)%h,1+i%3,1);}
}
function drawGround(g){
  rect(g,'#152c30',0,0,W,H);
  for(let y=3;y<=28;y++)for(let x=0;x<W/T;x++){
    if(y>27&&(x<16||x>=22))continue;
    const n=rnd(x,y),xx=x*T,yy=y*T;
    const zone=m.zones.slice(1).find(z=>inside(z,x+.5,y+.5))?.surface;
    const palette=zone==='granite'?['#667775','#74827e','#6d7c78']:zone==='wash-tile'?['#8b9790','#8b9d95','#92a198']:['#96a29a','#9ba89e','#a3aca2'];
    rect(g,palette[n%3],xx,yy,T,T);
    rect(g,'#607774',xx,yy,T,1);rect(g,'#6c817d',xx,yy,1,T);
    rect(g,'#bac3ad64',xx+1,yy+1,T-2,1);
    flecks(g,[palette[(n+1)%3],palette[(n+2)%3],'#b7bfb368'],xx+2,yy+3,T-4,T-4,5,n);
    if(zone==='granite')for(let i=0;i<6;i++)rect(g,'#92a3a268',xx+3+(i%3)*4,yy+4+Math.floor(i/3)*7,1,1);
    if((x===7||x===31)&&y%2===0)for(let i=0;i<4;i++)rect(g,'#75918c',xx+3+i*3,yy+7+(i%2)*2,2,1);
  }
  for(const [x,b] of [[8,10],[28,30]]){
    const sx=x*T,ex=b*T;
    polygon(g,'#c2d8cc24',[[sx,49],[ex,49],[ex+18,260],[sx+45,260]]);
    polygon(g,'#d6dfc628',[[sx+4,54],[ex-2,54],[ex+6,201],[sx+19,202]]);
  }
  for(const f of m.features){
    const x=f.x*T,y=f.y*T,w=f.w*T,h=f.h*T;rect(g,'#344b4d',x,y,w,h);rect(g,'#afbab0',x,y,w,1);
    if(h>w){for(let j=2;j<h;j+=4)rect(g,'#809789',x+1,y+j,w-2,1);}
    else{for(let j=2;j<w;j+=4)rect(g,'#788c83',x+j,y+1,1,h-2);}
  }
}
function mural(g,x,y,w,h){
  rect(g,'#3e5656',x,y,w,h);rect(g,'#b2ada0',x+2,y+2,w-4,h-4);
  rect(g,'#e8d9af',x+3,y+3,w-6,3);
  const xm=x+w*.51;
  polygon(g,'#b5c3b5',[[x+4,y+h-6],[xm-39,y+7],[xm-12,y+4],[xm+56,y+h-7]]);
  polygon(g,'#657e84',[[x+3,y+h-6],[xm-39,y+7],[xm-26,y+7],[xm-18,y+19],[xm-33,y+22],[xm-25,y+25],[xm+6,y+h-6]]);
  polygon(g,'#f3e8c9',[[xm-40,y+8],[xm-28,y+4],[xm-13,y+5],[xm+1,y+17],[xm-17,y+14],[xm-25,y+18],[xm-32,y+12]]);
  for(let xx=4;xx<w-4;xx++){
    const height=Math.sin(xx*.05)*2+Math.sin(xx*.106)*1.8;
    rect(g,'#779c9b',x+xx,y+h-11+height,1,9-height);
    if(xx%4!==0){rect(g,'#c8d3c1',x+xx,y+h-11+height,1,1);rect(g,'#a0b6ac',x+xx,y+h-7+height,1,1);}
  }
  for(let yy=4;yy<h-3;yy+=8)rect(g,'#566f6b38',x+3,y+yy,w-6,1);
  for(let xx=4;xx<w-3;xx+=11)rect(g,'#566f6b38',x+xx,y+3,1,h-6);
  rect(g,'#536865',x+1,y+h-3,w-2,2);
}
function walls(g){
  rect(g,'#102529',0,0,W,48);
  rect(g,'#384e4d',14,14,W-28,35);
  rect(g,'#a69b82',17,17,W-34,27);
  rect(g,'#e1cd9e',12,13,W-24,3);rect(g,'#6f695a',12,17,W-24,2);
  for(let i=0;i<8;i++){
    rect(g,'#806e56',18+i*78,16,5,30);rect(g,'#c4ac82',19+i*78,16,2,28);
  }
  for(const x of [37,107,465,533]){
    rect(g,'#504f49',x,19,39,22);rect(g,night?'#4d686b':'#c6d5bc',x+2,21,35,18);
    for(let i=0;i<3;i++)rect(g,'#657975',x+3,24+i*5,34,1);
    rect(g,'#657975',x+18,21,2,19);
  }
  mural(g,171,16,266,26);
  rect(g,'#354c4e',17,45,W-34,9);rect(g,'#a3a496',17,45,W-34,2);
  for(let x=22;x<W-22;x+=13){rect(g,'#c7bd9c',x,49,5,1);rect(g,'#607675',x,51,7,1);}
  for(const x of [0,W-22]){
    rect(g,'#3b5152',x,32,22,H-62);rect(g,'#7d9289',x+3,34,15,H-67);
    for(let y=52;y<H-27;y+=16){rect(g,'#536d6d',x+3,y,15,2);rect(g,'#b1b4a1',x+3,y+2,15,1);}
    rect(g,'#2d4446',x+3,35,2,H-65);
  }
  for(const [x,w] of [[1,260],[348,259]]){
    rect(g,'#203335',x,H-23,w,9);rect(g,'#899387',x,H-24,w,2);rect(g,'#4b655f',x,H-22,w,4);
  }
  rect(g,'#6e7a6e',16*T,H-27,6*T,4);rect(g,'#cabb96',16*T,H-26,6*T,1);
}
function shadow(g,x,y,w,d){rect(g,'#18323644',x+4,y+3,w-4,d);rect(g,'#1c333545',x+1,y,w-2,d);}
function railing(g,x,y,length,side){
  if(side==='vertical'){
    for(const dx of [-3,3]){rect(g,'#415a5a',x+dx,y+1,2,length);rect(g,'#dfded1',x+dx,y,1,length);rect(g,'#74928b',x+dx-1,y+length-1,4,3);}
    rect(g,'#c4c7b5',x-3,y+1,7,1);
  }else{
    for(const dy of [-3,3]){rect(g,'#496264',x+1,y+dy+1,length,2);rect(g,'#e4e6d4',x,y+dy,length,1);rect(g,'#688883',x,y+dy,3,4);}
  }
}
function bath(g,o){
  const x=o.x*T,y=o.y*T,w=o.w*T,h=o.h*T, main=o.id==='main', jet=o.id==='jet';
  const p=main?['#597f83','#559391','#6ba6a0']:jet?['#476d82','#4b7d90','#63a0ae']:['#668d78','#729b83','#80a890'];
  shadow(g,x-2,y+h-2,w+6,8);
  polygon(g,'#56716e',[[x+5,y],[x+w-5,y],[x+w,y+5],[x+w,y+h-5],[x+w-5,y+h],[x+5,y+h],[x,y+h-5],[x,y+5]]);
  rect(g,'#bbbaa2',x+5,y+2,w-10,h-5);
  rect(g,'#bbbaa2',x+2,y+5,w-4,h-12);
  rect(g,'#dbceb2',x+6,y+3,w-12,2);
  rect(g,'#778c7f',x+5,y+h-5,w-10,3);
  for(let i=13;i<w-10;i+=13){rect(g,'#808f81',x+i,y+1,1,6);rect(g,'#829182',x+i,y+h-8,1,7);}
  for(let i=13;i<h-10;i+=12){rect(g,'#889688',x+1,y+i,6,1);rect(g,'#849183',x+w-7,y+i,5,1);}
  rect(g,'#32595e',x+7,y+7,w-14,h-15);
  for(let i=10;i<h-8;i++)rect(g,p[Math.min(2,Math.floor((i-7)/(h*.32)))],x+8,y+i,w-16,1);
  rect(g,'#98c0ac77',x+8,y+h-11,w-16,1);
  if(main){
    const mid=x+w*.5;
    for(let i=0;i<4;i++){const yy=y+h-9-4*i;rect(g,'#8fac9fb2',mid-25+i*2,yy,50-i*4,4);rect(g,'#c5ccad',mid-25+i*2,yy,50-i*4,1);}
    railing(g,mid-31,y+h-23,27,'vertical');railing(g,mid+31,y+h-23,27,'vertical');
    rect(g,'#596f66',x+w*.48,y-3,w*.1,6);
    rect(g,'#829383',x+w*.49,y-2,w*.08,3);
    rect(g,'#b99860',x+w*.513,y+1,8,5);rect(g,'#e5c589',x+w*.513,y+1,8,2);
  }else if(jet){
    let xx=x+13,yy=y+11;
    for(let i=0;i<3;i++){
      rect(g,'#6f98a1',xx,yy+i*12,18,11);rect(g,'#acc8bf',xx,yy+i*12,14,1);
      rect(g,'#315966',xx+13,yy+3+i*12,4,4);rect(g,'#b6d6c7',xx+14,yy+4+i*12,1,1);
    }
    railing(g,x+w-22,y+h/2,26,'horizontal');
  }else{
    rect(g,'#a4bca199',x+8,y+h-23,w-16,12);rect(g,'#b8caad',x+8,y+h-23,w-16,1);
    for(let i=12;i<w-8;i+=19)rect(g,'#749b7f',x+i,y+h-22,1,9);
    for(let i=0;i<3;i++)rect(g,'#a4c7ae',x+8+i*4,y+13,1,h-38);
    railing(g,x-4,y+17,25,'horizontal');
  }
}
function stationRow(g,o){
  const x=o.x*T,y=o.y*T,w=o.w*T,h=o.h*T,mirror=o.facing==='west';
  for(let i=0;i<o.stations;i++){
    const gy=y+i*h/o.stations, right=x+w;
    rect(g,'#566d6b',x,gy,w,1);
    g.save();
    if(mirror){g.translate(right,gy);g.scale(-1,1);}else g.translate(x,gy);
    const back='#536a66';rect(g,back,0,2,10,33);rect(g,'#bec7b0',1,3,8,26);
    rect(g,'#829b91',3,5,6,15);rect(g,'#c9dbcc',3,5,5,5);rect(g,'#e7dfb9',2,4,8,1);
    rect(g,'#d8c5a1',10,5,11,19);rect(g,'#a8aa96',11,6,9,17);
    rect(g,'#6a807c',11,7,4,3);rect(g,'#e5e1c9',12,7,9,2);
    rect(g,'#bebda4',20,8,2,8);
    rect(g,'#25434866',19,13,16,13);
    const spriteReady=washAsset?.width>0;
    if(spriteReady){
      const aspect=washAsset.width/washAsset.height;
      g.drawImage(washAsset,8,6,25,Math.min(23,Math.round(25/aspect)));
    }else{
      rect(g,'#aa805d',19,17,12,7);rect(g,'#dac292',19,17,12,2);rect(g,'#6d634f',20,21,10,3);
    }
    rect(g,'#8d7656',30,25,7,6);rect(g,'#d3ae82',30,24,7,2);rect(g,'#b1966d',31,26,1,4);
    rect(g,'#c1b38d',15,24,5,5);rect(g,'#8c7758',15,24,5,1);
    g.restore();
  }
}
function utility(g,o){
  const x=o.x*T,y=o.y*T,w=o.w*T,h=o.h*T;
  shadow(g,x,y+h-3,w,7);
  rect(g,'#625f50',x+1,y+3,w-2,h-1);rect(g,'#b69a73',x+1,y,w-2,h-4);rect(g,'#d0ad81',x+3,y+1,w-6,2);
  if(o.kind==='rinse'){
    rect(g,'#676d61',x+3,y+3,w-6,h-9);rect(g,'#aec0ab',x+5,y+5,w-10,h-12);
    rect(g,'#c6ac6f',x+w*.42,y-2,5,7);rect(g,'#e4d09c',x+w*.42,y-2,8,2);
  }else{
    for(let i=5;i<w-4;i+=8){rect(g,'#947554',x+i,y+3,1,h-6);}
    rect(g,'#ddd6bb',x+7,y+5,11,7);rect(g,'#f3eaca',x+8,y+5,8,2);
  }
}
function halo(g,x,y,r,rgb,opacity){
  const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,'rgba('+rgb+','+opacity+')');a.addColorStop(1,'rgba('+rgb+',0)');
  g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r);
}
function wetLight(g,t){
  if(night)rect(g,'#10193683',0,0,W,H);else rect(g,'#4c734015',0,0,W,H);
  g.globalCompositeOperation='screen';
  for(const [x,y,r] of [[9,5.1,115],[29,5.1,116],[3,12,74],[35,14,76],[19,19.6,85],[18.8,26.7,65]])
    halo(g,x*T,y*T,r,night?'226,177,116':'247,221,168',night?.40:.33);
  halo(g,19*T,8*T,127,night?'106,171,224':'178,232,196',night?.37:.20);
  g.globalCompositeOperation='source-over';
  const edge=g.createRadialGradient(W*.51,H*.50,W*.25,W*.51,H*.51,W*.66);
  edge.addColorStop(0,'#0a263300');edge.addColorStop(1,night?'#08182587':'#14262966');
  g.fillStyle=edge;g.fillRect(0,0,W,H);
  for(let i=0;i<16;i++){
    const x=(1+rnd(i,17)%11)*3+42,y=(t*.3+i*.17)%1;
    g.globalAlpha=Math.sin(y*Math.PI)*.17;
    rect(g,'#fbefd3',x+(i%2?0:430),61+i*19%321,2,1);
  }
  g.globalAlpha=1;
}

for (const phase of ['evening','midnight']){
  night=phase==='midnight';
  const layer=createCanvas(W,H),g=layer.getContext('2d');
  g.imageSmoothingEnabled=false;
  drawGround(g);
  for(const o of m.obstacles){
    if(o.kind.startsWith('pool-'))bath(g,o);
    else if(o.kind==='wash-row')stationRow(g,o);
    else if(['rinse','chair'].includes(o.kind))utility(g,o);
  }
  walls(g);
  wetLight(g,2.1);
  await writeFile(new URL(phase+'.png',target),layer.toBuffer('image/png'));
}
const gmap=createCanvas(96,96),ctx=gmap.getContext('2d');
const g=ctx.createRadialGradient(48,48,0,48,48,48);
for(const [at,opacity] of [[0,.9],[.25,.58],[.57,.14],[1,0]])g.addColorStop(at,'rgba(255,255,255,'+opacity+')');
ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
await writeFile(new URL('glow.png',target),gmap.toBuffer('image/png'));
console.log('Wrote 2 backgrounds + shared glow texture: '+W+'×'+H);
