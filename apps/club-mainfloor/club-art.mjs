// World coordinates throughout; baked flooring, layerable furnishings and emissive accents.
const U=16,TAU=2*Math.PI;
export const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
const line=(g,x,y,a,b,c,w=1)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();};
const ellipse=(g,x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();};
const rng=(x,y,s=0)=>{let i=Math.imul(x+7,2654435761)^Math.imul(y+79,1597334677)^Math.imul(s+501,2136624203);i=Math.imul(i^(i>>>16),2246822519);return ((i^(i>>>13))>>>0)/4294967296;};
const tileStyle={
 '.':['#222432','#292b39','#373747','#504457'],
 l:['#423039','#48323c','#543940','#6c5152'],
 b:['#49333c','#573d41','#66494d','#a78178'],
 d:['#232841','#29283f','#37415b','#64708e'],
 c:['#302739','#35293b','#413044','#544451'],
 e:['#3b2934','#442f3b','#513442','#795b56'],
 s:['#292939','#353346','#423c54','#756479'],
 r:['#2b2835','#33313e','#433b48','#796473'],
 m:['#303146','#3b3850','#454359','#8e86a6']
};
function material(g,type,x,y){
 const u=x*U,v=y*U,p=tileStyle[type]??tileStyle['.'],h=rng(x,y);
 rect(g,u,v,U,U,p[Math.floor(h*2.8)]);
 if(type==='l'||type==='s'||type==='r'){
  for(let j=0;j<4;j++){
   const k=v+4*j;
   rect(g,u,k+3,U,1,'#180d1e65');rect(g,u+Math.floor(rng(x,y,j)*10),k+1,4,1,'#d1aa831b');
   if((x+j+y)%2===0)rect(g,u+(j*3+4)%16,k,1,3,'#1712227d');
  }
 }else{
  rect(g,u,v+15,U,1,'#141423a0');rect(g,u+15,v,1,U,'#1414238c');
  rect(g,u,v,15,1,'#ffd8b31a');rect(g,u,v+1,1,14,'#ffd8b310');
  if(type==='b'||type==='.'||type==='e'||type==='m'){
   let start=v+Math.floor(rng(x,y,16)*10)+2;
   for(let i=1;i<14;i++){
    const turn=Math.floor(rng(x,y,17+i)*3)-1;start=Math.max(v+2,Math.min(v+13,start+turn));
    rect(g,u+i,start,1,1,type==='b'?'#ffc9a433':'#be9fe01b');
    if(i%6===0)rect(g,u+i,start+1,2,1,'#100d1a2a');
   }
  }
  if(type==='d'){
   rect(g,u+1,v+1,14,1,p[3]+'70');rect(g,u+1,v+13,14,1,p[3]+'40');
   rect(g,u+1,v+2,1,12,p[3]+'40');rect(g,u+13,v+2,1,12,p[3]+'26');
   if((x+y)%2===0){rect(g,u+3,v+4,8,2,'#d5c5ff13');rect(g,u+8,v+6,3,1,'#d5c5ff18');}
  }
 }
 for(let i=0;i<8;i++){
  const a=Math.floor(rng(x,y,40+i)*14)+1,b=Math.floor(rng(x,y,70+i)*14)+1;
  rect(g,u+a,v+b,i%3===0?2:1,1,i%2===0?'#ead0b217':'#120d2018');
 }
}
function wall(g,x,y,w,h){
 const u=x*U,v=y*U,north=y===0,south=y===h-1,side=x===0||x===w-1,door=(side&&y>=16&&y<=18)||(south&&x>=16&&x<=19);
 rect(g,u,v,16,16,door?'#2c4039':'#1b1327');
 if(door){
  rect(g,u+1,v+1,14,14,'#223a35');rect(g,u+1,v,2,16,'#8b7f60');rect(g,u+14,v,1,16,'#b39c72');
  rect(g,u+4,v+8,8,2,'#72d6a1');return;
 }
 const yLine=north?12:south?1:5;
 rect(g,u+1,v+1,14,14,'#2d243a');
 for(let i=2;i<15;i+=3){
  if(north||south)line(g,u+i,v+2,u+i,v+13,'#443047');
  else line(g,u+1,v+i,u+14,v+i,'#443047');
 }
 rect(g,u,v+yLine,16,2,'#0f101c');
 if(north||south)rect(g,u,v+yLine,16,1,'#8d6276');
 else rect(g,u+(x===0?12:2),v,1,16,'#855e74');
 if((x+y)%5===0){rect(g,u+5,v+5,6,3,'#ca8c7e');rect(g,u+6,v+5,4,1,'#ffd6a6');}
}
function rail(g,x,y,w,c='#d2ab7c'){
 rect(g,x,y,w,4,'#1b1321');rect(g,x,y,w,1,c);rect(g,x+1,y+2,w-2,1,c+'45');
}
function sign(g,x,y,word,color){
 g.font='bold 9px ui-monospace,monospace';g.textAlign='center';g.textBaseline='middle';
 const w=Math.ceil(g.measureText(word).width)+10;
 rect(g,x-w/2,y-6,w,12,'#100d1ae8');
 rect(g,x-w/2,y+5,w,1,color+'65');
 g.fillStyle=color;g.fillText(word,x,y);
}
function carpet(g,x,y,w,h){
 rect(g,x,y,w,h,'#311c35');rect(g,x+1,y+1,w-2,h-2,'#4b2a45');
 for(let a=x+6;a<x+w-4;a+=8)for(let b=y+6;b<y+h-4;b+=8){
  rect(g,a,b-1,1,3,'#8c5970');rect(g,a-1,b,3,1,'#8c5970');
 }
 g.strokeStyle='#c38c78';g.lineWidth=1;g.strokeRect(x+1.5,y+1.5,w-3,h-3);
 g.strokeStyle='#765068';g.strokeRect(x+4.5,y+4.5,w-9,h-9);
}
export function bakeFloor(g,m){
 const {tiles,width:w,height:h}=m;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=tiles[y][x];
  if(t==='#')wall(g,x,y,w,h);
  else material(g,t==='X'?(m.props.find(p=>p.footprint&&x>=p.footprint[0]&&x<p.footprint[0]+p.footprint[2]&&y>=p.footprint[1]&&y<p.footprint[1]+p.footprint[3])?.floor??'r'):t,x,y);
 }
 const left=5*U,right=31*U,back=3*U,stage=9*U,front=23*U,mid=w*U/2;
 // The low stage sits in a continuous hall, with an uninterrupted approach.
 rect(g,left,back-14,right-left,17,'#1c142c');
 rail(g,left,back-15,right-left,'#886878');
 rail(g,left,back+9,right-left,'#7b5f81');
 for(let i=0;i<12;i++){
  const x=left+12+i*35;
  rect(g,x,back-12,2,22,'#95678370');
  rect(g,x+3,back-12,1,22,'#f4b9a540');
 }
 for(const x of [left+4,right-9]){
  rect(g,x,back-10,6,89,'#242035');rect(g,x,back-10,2,89,'#68526b');
  for(let i=0;i<8;i++)rect(g,x+3,back+i*9,1,5,'#dd95de75');
 }
 for(const y of [stage-13,stage-7,stage-2]){
  rect(g,left+2,y,right-left-4,3,'#131322');rect(g,left+2,y,right-left-4,1,'#b1799f');
  for(let x=left+6;x<right-6;x+=10)rect(g,x,y+1,3,1,'#f4a9d653');
 }
 // Brass inlays and polished terrazzo around one uninterrupted dance floor.
 for(const [o,c] of [[0,'#b9848c'],[3,'#70546f'],[7,'#a6739b']]){
  g.strokeStyle=c;g.lineWidth=1;g.strokeRect(left+o+.5,stage+o+.5,right-left-o*2-1,front-stage-o*2-1);
 }
 for(const x of [left+12,right-16])for(let y=stage+10;y<front-6;y+=12){
  rect(g,x,y,4,1,'#ec9faf55');rect(g,x+1,y-1,2,3,'#ec9faf76');
 }
 for(const side of [0,1]){
  const a=side===0?left-18:right+8;
  for(let y=72;y<front+18;y+=8)rect(g,a,y,7,1,'#b59f8363');
 }
 const cy=(stage+front)/2+5;
 g.save();g.translate(mid,cy);
 for(const [rx,ry,c] of [[116,64,'#e4a0b55c'],[113,62,'#b78bb36a'],[103,55,'#a67ca55c'],[81,42,'#a67ca544']]){
  g.strokeStyle=c;g.lineWidth=1;g.beginPath();g.moveTo(-rx,0);g.lineTo(0,-ry);g.lineTo(rx,0);g.lineTo(0,ry);g.closePath();g.stroke();
 }
 for(let i=-4;i<=4;i++){
  const x=i*13,hh=43-Math.abs(i)*7;
  line(g,x,0,0,-hh,'#c190b449');line(g,x,0,0,hh,'#c190b449');
 }
 ellipse(g,0,0,8,5,'#bca5c2a0');ellipse(g,0,0,6,3,'#656099');ellipse(g,0,0,2,1.5,'#f5b3d5');
 g.restore();
 // One front opening and two lateral doors; only the egress trails glow green.
 for(let i=0;i<8;i++)for(const x of [i*8+12,w*U-i*8-14]){
  rect(g,x,17*U+11,5,2,'#335d52');if(i<5)rect(g,x,17*U+11,3,1,'#8af0b5');
 }
 for(let i=0;i<11;i++){
  const y=front+i*4;rect(g,mid-31,y,8,1,'#d49c878b');rect(g,mid+23,y,8,1,'#d49c878b');
 }
 sign(g,22,17*U-5,'‹ EXIT','#a8ffe2');sign(g,w*U-23,17*U-5,'EXIT ›','#a8ffe2');
 sign(g,mid,14,'M I D N I G H T','#efa1d5');
}
export function drawShadow(g,p){
 if(p.kind==='backdrop')return;
 const [tx,ty]=p.at,x=tx*U,y=ty*U,[w,h]=p.size;
 ellipse(g,x+3,y+2,w*.54,Math.max(3,Math.min(h*.2,12)),'#0c091a90');
 ellipse(g,x+1,y+1,w*.47,Math.max(2,Math.min(h*.11,7)),'#080512a8');
}
function fallback(g,p){
 const [tx,ty]=p.at,x=tx*U,y=ty*U,[w,h]=p.size,left=Math.round(x-w/2),top=Math.round(y-h),kind=p.kind;
 if(kind==='backdrop'){
  rect(g,left+5,top+22,w-10,h-24,'#1a1426');rail(g,left+4,top+20,w-8,'#b18196');
  for(let k=0;k<19;k++){
   const a=left+12+k*(w-24)/18,m=Math.abs(9-k);
   const z=top+26+m*1.5;
   line(g,a,z,x,top+54,k%3===0?'#edb1cb':'#8e6391',1.8);
   rect(g,a-1,z-2,2,2,'#d092bf');
  }
  ellipse(g,x,top+29,8,8,'#412b46');
  g.strokeStyle='#f0b0c8';g.lineWidth=1;g.beginPath();g.arc(x,top+29,7,0,TAU);g.stroke();
  for(let a=-5;a<6;a+=3)for(let b=-5;b<6;b+=3)if(a*a+b*b<34)rect(g,x+a,top+29+b,2,2,(a+b)%2?'#f6c3ce':'#d7a0bc');
  return;
 }
 if(kind==='edgeRail'){
  for(let j=1;j<h;j+=11){
   ellipse(g,x-1,top+j,5,3,'#191423');rect(g,x-2,top+j-4,2,6,'#a8837d');
  }
  rect(g,x-3,top+1,6,h-1,'#463140');rect(g,x-3,top+1,2,h-1,'#b4867c');rect(g,x,top+1,1,h-1,'#f1bc9a');
  return;
 }
 if(kind==='counter'){
  rect(g,left+3,top+1,w-6,h-1,'#25171f');rect(g,left+2,top,w-5,h-4,'#573440');
  rect(g,left+2,top+2,1,h-7,'#d4a77f');rect(g,left+w-5,top+2,1,h-6,'#8c5646');
  rect(g,left+4,top+3,12,h-9,'#302731');
  for(let i=0;i<h-11;i+=2){const m=Math.floor(rng(i,left)*8);rect(g,left+5+m,top+4+i,3,1,'#b990a250');}
  for(const [i,c] of ['#a683b2','#d88b6d','#e0a574','#8998bc','#b67997'].entries()){
   const q=top+8+i*12;rect(g,left+10,q,3,5,c);rect(g,left+11,q-1,1,2,'#f4cba4');
   rect(g,left+17,q,6,4,'#201824');rect(g,left+18,q+1,4,1,'#ce9b77');
  }
  rail(g,left+2,y-5,w-5,'#e8b37c');return;
 }
 if(kind==='stanchion'){
  for(const dx of [-9,9]){
   ellipse(g,x+dx,y-1,4,2,'#70546b');rect(g,x+dx-1,top+8,2,h-10,'#d6b184');rect(g,x+dx,top+8,1,h-10,'#76575f');
   ellipse(g,x+dx,top+8,2.5,2.5,'#f1cf9d');
  }
  g.strokeStyle='#9b315c';g.lineWidth=2;g.beginPath();g.moveTo(x-8,top+12);g.quadraticCurveTo(x,top+21,x+8,top+12);g.stroke();return;
 }
 if(kind==='table'){
  ellipse(g,x,y-5,3,7,'#bf8a7e');ellipse(g,x,y-h/2,w/2,h*.35,'#6a5268');ellipse(g,x,y-h*.55,w/2-2,h*.28,'#2b3551');
  rect(g,x-3,y-h*.62,3,5,'#f4bf7c');rect(g,x+6,y-h*.6,2,4,'#e38c93');return;
 }
 const pal=kind==='sofa'?['#301c35','#784164','#b5718d']:kind==='bar'||kind==='counter'?['#30202c','#815342','#f2ba87']:['#211c33','#443450','#a683af'];
 rect(g,left+3,top+5,w-6,h-5,pal[0]);rect(g,left+1,top+2,w-2,Math.max(6,h*.62),pal[1]);
 rect(g,left+3,top,w-6,2,pal[2]);rail(g,left+2,Math.round(y-h*.3),w-4,pal[2]);
 if(kind==='speakers'){
  for(const yy of [top+h*.28,top+h*.64]){
   ellipse(g,x,yy,w*.28,Math.min(w*.25,h*.185),'#211e33');
   ellipse(g,x,yy,w*.19,Math.min(w*.17,h*.132),'#8074ad');ellipse(g,x,yy,w*.07,h*.05,'#b6abe5');
  }
 }else if(kind==='bar'||kind==='rack'){
  for(let a=left+4,i=0;a<left+w-4;a+=5,i++){
   const base=top+h*.53,hh=4+Math.floor(rng(a,y)*9);
   rect(g,a,base-hh,3,hh,['#b56f85','#dca477','#62afb3','#888ccc'][i%4]);rect(g,a+1,base-hh-2,1,2,'#e7b293');
   if(h>28)rect(g,a,base+4,3,6,['#a77ba4','#8dbacd','#a77965'][i%3]);
  }
 }else if(kind==='dj'){
  for(const vx of [x-w*.28,x+w*.28]){ellipse(g,vx,top+h*.28,w*.11,Math.min(12,h*.19),'#1b182d');ellipse(g,vx,top+h*.28,w*.065,Math.min(7,h*.11),'#645884');ellipse(g,vx,top+h*.28,2,2,'#e2a6bc');}
  for(let a=x-8;a<x+8;a+=3)rect(g,a,top+h*.23,1,Math.max(3,h*.13),'#d09b99');
 }else if(kind==='sofa'){
  for(let a=left+7;a<left+w-5;a+=11)for(let b=top+5;b<top+h*.6;b+=7){
   rect(g,a,b,2,2,'#361e40');rect(g,a+2,b+1,2,1,'#c07799');
  }
 }else{
  for(let a=left+5;a<left+w-4;a+=7)rect(g,a,top+6,2,h*.45,'#b08389');
 }
}
export function drawProp(g,p,sprites){
 const [tx,ty]=p.at,x=tx*U,y=ty*U,[w,h]=p.size,img=sprites[p.kind];
 if(!img){fallback(g,p);return;}
 const s=Math.min(w/img.width,h/img.height),rw=Math.round(img.width*s),rh=Math.round(img.height*s);
 g.imageSmoothingEnabled=false;g.drawImage(img,Math.round(x-rw/2),Math.round(y-rh),rw,rh);
}
export function reflectStage(g,props,sprites){
 const selection=props.filter(p=>p.kind==='dj'||p.kind==='speakers');
 g.save();g.beginPath();g.rect(90,9*U,396,35);g.clip();
 // Individual vertically mirrored furnishings begin at the stage lip, dimmed by the polished slab.
 for(let row=0;row<9;row++){
  g.save();g.beginPath();g.rect(90,9*U+4*row,396,3);g.clip();g.globalAlpha=.19*(1-row/9);
  for(const p of selection){
   g.save();g.translate(0,9*U+p.at[1]*U*.46);g.scale(1,-.46);drawProp(g,p,sprites);g.restore();
  }
  g.restore();
 }
 g.restore();
}
export function drawVisitor(g,p,time,walking,direction,atlas){
 if(!atlas){drawAvatar(g,p,time,walking,direction);return;}
 const w=atlas.width/4,h=atlas.height/4;
 const row=Math.abs(direction[0])>Math.abs(direction[1])?(direction[0]<0?1:2):(direction[1]<0?3:0);
 const column=walking>0?Math.floor(time/115)%4:0,x=Math.round(p.x*U),y=Math.round(p.y*U);
 ellipse(g,x,y,6,2.5,'#0b071caf');g.imageSmoothingEnabled=false;
 g.drawImage(atlas,column*w,row*h,w,h,x-10,y-24,20,26);
}
export function drawAvatar(g,player,time,walking,direction){
 const x=Math.round(player.x*U),y=Math.round(player.y*U),step=walking>0?(Math.floor(time/112)%2?1:-1):0,head=step?1:0;
 ellipse(g,x+1,y+2,6,3,'#110e1cb5');
 rect(g,x-4,y-12+head,8,10,'#20172a');rect(g,x-3,y-13+head,6,7,'#4e2639');
 rect(g,x-2,y-11+head,5,4,'#e5aa9b');rect(g,x-3,y-12+head,6,2,'#715069');
 rect(g,x-3,y-7+head,7,6,'#5963a8');rect(g,x-2,y-7+head,5,2,'#9b98ca');rect(g,x-1,y-6+head,3,4,'#585893');
 rect(g,x-3,y-4,2,3,'#d6a28d');rect(g,x+3,y-4,1,3,'#c08983');
 rect(g,x-2,y-1+step,2,3,'#211a32');rect(g,x+1,y-1-step,2,3,'#2f2540');
 rect(g,x-2,y+1+step,2,1,'#bcc2e7');rect(g,x+1,y+1-step,2,1,'#a3a1c7');
 if(direction[1]<0)rect(g,x-3,y-11+head,6,3,'#503549');
 else{if(direction[0]<=0)rect(g,x-1,y-10+head,1,1,'#38273b');if(direction[0]>=0)rect(g,x+1,y-10+head,1,1,'#38273b');}
 rect(g,x,y-17,1,3,'#fff3de');rect(g,x-1,y-16,3,1,'#fff3de');
}
export function paintLight(g,m,time,inspection,still=false){
 const w=m.width*U,h=m.height*U;
 rect(g,0,0,w,h,inspection?'#e2e1f321':'#120e255d');
 g.globalCompositeOperation='screen';
 for(const [i,p] of m.lights.entries()){
  const [tx,ty]=p.at,x=tx*U+8,y=ty*U+8;
  const color=inspection?(i>=8?'#59c2a5':'#a6a3ac'):p.color;
  const r=(p.radius+(inspection||still?0:Math.sin(time*.00061+i)*.27))*U;
  g.save();g.translate(x,y);g.scale(1,0.79);rect(g,-r,-r,2*r,2*r,lightGradient(g,color,r,inspection));g.restore();
 }
 if(!inspection){
  const phase=still ? .6 : (time%8000)/8000; // 8-second seamless phrase, no strobe.
  const y=9*U-14,mid=18*U;
  const choreography=[
   {sx:mid-143, color:'#79b8ff',bias:83,amplitude:69,offset:0},
   {sx:mid-48, color:'#bf83f9',bias:-38,amplitude:78,offset:.25},
   {sx:mid+48,color:'#f78cb5',bias:38,amplitude:78,offset:.75},
   {sx:mid+143,color:'#86d0f7',bias:-83,amplitude:69,offset:.5}
  ];
  g.save();g.beginPath();g.rect(5*U+5,8*U,26*U-10,15*U);g.clip();
  for(const [i,fx] of choreography.entries()){
   const step=TAU*(phase+fx.offset),tx=mid+fx.bias+Math.sin(step)*fx.amplitude,ty=y+136+Math.cos(step)*29;
   const c=fx.color,grad=g.createLinearGradient(fx.sx,y,tx,ty);
   grad.addColorStop(0,c+'8a');grad.addColorStop(.24,c+'55');grad.addColorStop(.65,c+'2a');grad.addColorStop(1,c+'02');
   g.fillStyle=grad;g.beginPath();g.moveTo(fx.sx-2,y);g.lineTo(tx-22,ty);g.lineTo(tx+23,ty);g.lineTo(fx.sx+2,y);g.closePath();g.fill();
   line(g,fx.sx,y,tx-(i%2?8:-8),ty-10,c+'54',1);
   g.save();g.translate(tx,ty);g.scale(1,.29);rect(g,-32,-32,64,64,lightGradient(g,c,32,false));g.restore();
   ellipse(g,tx,ty,12,3,c+'52');
   if(!still)for(let j=0;j<6;j++){
    const u=((phase+j*.172+i*.118)%1),px=fx.sx+(tx-fx.sx)*u+(rng(j,i,99)-.5)*u*21;
    rect(g,Math.round(px),Math.round(y+(ty-y)*u),1,1,c+'58');
   }
  }
  // Mirror-ball caustics drift across the raised floor, never cutting across the exit signs.
  for(let i=0;i<28;i++){
   const a=i*.641+phase*TAU,r=25+rng(i,12)*123,x=mid+Math.cos(a)*r,y=230+Math.sin(a)*r*.52;
   const c=['#e5b7f43e','#9bccfa49','#fad3e24d'][i%3];
   rect(g,Math.round(x),Math.round(y),i%6===0?3:2,1,c);
  }
  g.restore();
  for(const fx of choreography){
   rect(g,fx.sx-4,y-3,8,5,'#27243a');
   rect(g,fx.sx-3,y-1,6,2,fx.color);rect(g,fx.sx-1,y-1,2,1,'#ffe8f1');
  }
 }
 g.globalCompositeOperation='source-over';
}
function lightGradient(g,color,r,inspection){const d=g.createRadialGradient(0,0,0,0,0,r);d.addColorStop(0,color+(inspection?'4c':'65'));d.addColorStop(.42,color+(inspection?'1c':'2c'));d.addColorStop(1,color+'00');return d;}
