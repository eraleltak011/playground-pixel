// The original clay atlas is unchanged. Poses use real atlas steps and trimmed
// pieces of the first row (sleeves and towel), in 160×220 source coordinates.
const W=160,H=220,SOLE=213,TAU=Math.PI*2;
const clip01=n=>Math.min(1,Math.max(0,n));
const smooth=n=>{n=clip01(n);return n*n*(3-2*n);};
const phase=(t,a,b)=>smooth((t-a)/(b-a));
const pulse=(t,a,b,c,d)=>phase(t,a,b)*(1-phase(t,c,d));
const neutral=()=>({state:'rest',row:0,breathe:0,sway:0,lift:0,lean:0,right:0,left:0,rag:0,blink:0,bow:0});
const duration={dab:920,cheer:830,skip:560,stretch:1420,wave:1320,bow:980};
const gestures=new Set(Object.keys(duration));
const stepped=t=>{
 const p=(t%384)/384;
 const row=p<.13||p>=.88?0:p<.47?1:p<.62?0:2;
 return {row,lift:1.45*(Math.sin(2*Math.PI*p)**2),lean:Math.sin(TAU*p)*.021,sway:Math.sin(TAU*p)*.92};
};
export function createVisitorMotion(){
 let moving=false,reduced=false,active=true,gait=0,rest=0,breath=0,recover=0,recoverStart=0;
 let kind=null,elapsed=0,autoId=0,automatic=false,finalFrame=false;
 const autoplay=['stretch','dab','stretch'];
 function begin(name,auto=false){kind=name;elapsed=0;automatic=auto;rest=0;}
 function update(dt,{moving:next=false,reduced:less=false,active:on=true}={}){
  const wasAnimating=Boolean(moving||recover>0||kind);finalFrame=false;
  dt=Math.max(0,Math.min(84,Number(dt)||0));reduced=Boolean(less);active=Boolean(on);
  if(reduced){moving=next;kind=null;elapsed=0;gait=0;recover=0;rest=0;finalFrame=wasAnimating;return}
  if(!active&&automatic){kind=null;elapsed=0;automatic=false;}
  if(next){
   if(!moving)gait=0;
   if(kind&&kind!=='skip'){kind=null;elapsed=0;}
   gait+=dt;recover=0;rest=0;
  }else{
   if(moving){recoverStart=stepped(gait).lean;recover=180;rest=0;}
   if(recover>0)recover=Math.max(0,recover-dt);
   if(active){breath+=dt;rest+=dt;}
  }
  moving=Boolean(next);
  if(kind){
   elapsed+=dt;
   if(elapsed>=duration[kind]){kind=null;elapsed=0;automatic=false;}
  }else if(!moving&&active&&recover===0&&rest>=(autoId===0?4600:8400)){
   begin(autoplay[autoId%autoplay.length],true);autoId++;
  }
  finalFrame=wasAnimating&&!moving&&recover===0&&kind===null;
 }
 function trigger(name){
  if(!gestures.has(name)||reduced)return false;
  if(moving&&name!=='skip')return false;
  begin(name);return true;
 }
 function reset(){
  moving=false;gait=0;rest=0;breath=0;recover=0;recoverStart=0;kind=null;elapsed=0;autoId=0;automatic=false;finalFrame=false;
 }
 function pose(){
  const p=neutral();
  if(reduced)return p;
  if(moving){Object.assign(p,stepped(gait));p.state='walk';}
  else if(recover>0){
   const t=1-recover/180;
   p.state='settle';p.breathe=-.9*Math.sin(Math.PI*t);p.lean=recoverStart*(1-smooth(t));
  }else if(active){
   p.state='idle';p.breathe=1.24*Math.sin(breath*.0025);p.sway=.64*Math.sin(breath*.00125);
   const b=breath%4250;p.blink=pulse(b,2790,2825,2865,2910);
  }
  if(!kind)return p;
  const q=clip01(elapsed/duration[kind]);p.state=kind;
  if(kind==='skip'){
   // A preparatory heel plant, one buoyant hop, and a damped landing.
   const flight=pulse(q,.16,.48,.51,.83);
   p.lift+=9.2*flight;
   p.lean-=.035*flight;
   p.breathe+=-2.35*pulse(q,0,.12,.16,.30)-1.85*pulse(q,.72,.85,.88,1);
   if(!moving)p.row=q>.30&&q<.66?1:0;
  }
  if(kind==='stretch'){
   const raise=pulse(q,.04,.43,.52,.92);
   p.right=-1.65*raise;p.left=1.66*raise;p.breathe+=2.1*raise;
   p.lean+=.027*Math.sin(q*TAU);p.blink=Math.max(p.blink,pulse(q,.31,.41,.53,.64));
  }
  if(kind==='wave'){
   const raise=pulse(q,.04,.26,.76,.97);
   p.right=-2.16*raise+.29*Math.sin((q-.26)*TAU*4.25)*pulse(q,.22,.31,.68,.78);
   p.lean-=.027*raise;
  }
  if(kind==='bow'){
   // Keep both soles in place; the jacket and head bow around the hips.
   p.bow=pulse(q,.03,.37,.57,.99);
   p.breathe-=8.5*p.bow;
   p.blink=Math.max(p.blink,pulse(q,.26,.34,.62,.74));
  }
  if(kind==='dab'){
   const raise=pulse(q,.02,.30,.68,.99);
   const pat=.052*Math.sin(q*TAU*3)*pulse(q,.25,.37,.59,.73);
   p.right=(-2.49+pat)*raise;p.rag=pulse(q,.13,.27,.72,.88);
   p.lean-=.023*raise;
   p.blink=Math.max(p.blink,pulse(q,.37,.43,.54,.62));
  }
  if(kind==='cheer'){
   const raise=pulse(q,.05,.31,.58,.94);
   p.right=-1.91*raise;p.left=1.92*raise;p.lift+=4.6*pulse(q,.2,.37,.41,.64);
   p.lean+=.042*Math.sin(q*TAU)*raise;
   p.blink=Math.max(p.blink,pulse(q,.39,.45,.54,.63));
  }
  return p;
 }
 return {update,trigger,reset,pose,get animating(){return moving||recover>0||kind!==null||finalFrame;}};
}

const arms={
 down:{
  right:{pivot:[107,125],polygon:[[102,117],[113,119],[130,137],[135,147],[129,151],[132,161],[124,170],[110,169],[107,161],[109,151],[104,144]]},
  left:{pivot:[53,125],polygon:[[56,116],[47,118],[30,137],[25,146],[31,152],[29,162],[36,170],[50,169],[53,162],[51,151],[55,143]]}
 },
 up:{
  right:{pivot:[107,124],polygon:[[103,117],[113,119],[129,136],[134,147],[129,152],[132,164],[124,170],[110,169],[109,162],[110,153],[104,143]]},
  left:{pivot:[53,124],polygon:[[56,117],[47,119],[30,137],[26,147],[30,152],[28,164],[36,170],[50,169],[52,162],[51,153],[55,144]]}
 }
};
// Separate silhouettes for the loose coat; the robe's cutouts do not fit it.
const coatArms={
 down:{
  right:{pivot:[107,119],polygon:[[104,109],[114,113],[127,134],[134,149],[134,161],[126,170],[117,171],[111,165],[112,155],[108,143]]},
  left:{pivot:[53,119],polygon:[[56,109],[46,113],[33,134],[26,149],[26,161],[34,170],[43,171],[49,165],[48,155],[52,143]]}
 },
 up:{
  right:{pivot:[112,123],polygon:[[108,115],[117,116],[126,129],[132,142],[133,153],[128,162],[121,166],[113,159],[111,148],[109,140]]},
  left:{pivot:[48,123],polygon:[[52,115],[43,116],[34,129],[28,142],[27,153],[32,162],[39,166],[47,159],[49,148],[51,140]]}
 }
};
// A cheek reveal comes from the same image. It softly replaces the eye value,
// then a curved dark clay lash is put on top. It is never a pair of sticker eyes.
const eyes={
  down:[[63,85,8,13,58,94],[96,85,8,13,101,94]],
  side:[[122,82,7,12,125,94]],
  up:[]
};
function shape(ctx,pts){
 pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
}
function drawTile(ctx,atlas,col,row=0){ctx.drawImage(atlas,col*W,row*H,W,H,0,0,W,H);}
function withMask(ctx,pts,callback){
 ctx.save();ctx.beginPath();shape(ctx,pts);ctx.clip();callback();ctx.restore();
}
function drawArm(ctx,atlas,col,arm,a,{rag=0,offset=[0,0]}={}){
 const [x,y]=arm.pivot;
 ctx.save();ctx.translate(x+offset[0],y+offset[1]);ctx.rotate(a);
 ctx.translate(-x,-y);
 withMask(ctx,arm.polygon,()=>drawTile(ctx,atlas,col));
 if(rag>.01){
  // Small loose corner drawn with the folded towel texture instead of a flat stamp.
  // Attach at the actual part of the hand then counterrotate the end of the fabric.
  ctx.save();ctx.globalAlpha*=rag;ctx.translate(x+15,y+35);ctx.rotate(-a*.42);
  ctx.beginPath();shape(ctx,[[-11,-10],[3,-14],[15,-9],[13,2],[7,9],[-11,7]]);ctx.clip();
  ctx.drawImage(atlas,col*W+56,18,38,24,-13,-15,30,26);
  ctx.restore();
 }
 ctx.restore();
}
function blink(ctx,atlas,col,view,amount){
 if(amount<.12)return;
 for(const [x,y,w,h,sx,sy] of eyes[view]){
  ctx.save();ctx.globalAlpha*=amount*.95;
  ctx.beginPath();ctx.ellipse(x,y,w*.62,h*.62,0,0,TAU);ctx.clip();
  ctx.drawImage(atlas,col*W+sx-3,sy-4,6,7,x-w/2-1,y-h/2-2,w+2,h+4);ctx.restore();
  ctx.save();ctx.globalAlpha*=amount;ctx.strokeStyle='#674435';ctx.lineWidth=1.55;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x-w*.42,y+.5);ctx.quadraticCurveTo(x,y+3,x+w*.43,y-.32);ctx.stroke();ctx.restore();
 }
}
export function drawVisitorPose(ctx,atlas,pose,{x,y,size,face='down',night=false,casual=false}){
 if(!ctx||!atlas||!(size>0))return;
 const col=face==='up'?2:face==='left'||face==='right'?1:0;
 const view=col===2?'up':col===1?'side':'down';
 const sleeves=casual?coatArms:arms,front=sleeves.down;
 const groundScale=size/H;
 ctx.save();ctx.translate(x,y);ctx.scale((face==='left'?-1:1)*groundScale,groundScale);
 if(night)ctx.filter='brightness(.84) saturate(.88)';
 ctx.translate(-80,-SOLE-(pose.lift||0));
 const row=pose.row||0;
 // Feet do not deform. Upper-body expansion pivots at the bottom of the robe;
 // the 5-pixel overlap is intentional, within the same clay robe texture.
 const movingArms=!row&&(Math.abs(pose.right||0)>.04||Math.abs(pose.left||0)>.04);
 if(row){
  ctx.translate(80,SOLE);ctx.rotate(pose.lean||0);ctx.translate(-80,-SOLE);
  drawTile(ctx,atlas,col,row);ctx.restore();return;
 }
 ctx.drawImage(atlas,col*W,175,W,H-175,0,175,W,H-175);
 ctx.save();ctx.translate(80+(pose.sway||0),180);
 // Mirror the body after drawing, so it bows forward in both side views.
 ctx.rotate((pose.lean||0)+(view==='side'?.20:0)*(pose.bow||0));
 ctx.scale(1,1+(pose.breathe||0)/180);ctx.translate(-80,-180);
 if(movingArms&&view==='side'){
  // The far-side sleeve emerges from behind the torso while the near-side
  // relaxed arm stays on the original silhouette. No hole in the side atlas.
  if(Math.abs(pose.right)>.04)drawArm(ctx,atlas,0,front.right,pose.right*.95,{rag:pose.rag,offset:casual?[-16,-1]:[-10,-2]});
  if(Math.abs(pose.left)>.04)drawArm(ctx,atlas,0,front.left,pose.left*.76,{offset:casual?[6,1]:[18,4]});
 }
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,180);
 const liveArms=sleeves[view];
 const armVisible=(side)=>movingArms&&liveArms&&Math.abs(pose[side]||0)>.04;
 if(armVisible('left'))shape(ctx,liveArms.left.polygon);
 if(armVisible('right'))shape(ctx,liveArms.right.polygon);
 ctx.clip('evenodd');drawTile(ctx,atlas,col);ctx.restore();
 if(armVisible('left'))drawArm(ctx,atlas,col,liveArms.left,pose.left);
 if(armVisible('right'))drawArm(ctx,atlas,col,liveArms.right,pose.right,{rag:pose.rag});
 if(!casual)blink(ctx,atlas,col,view,pose.blink||0);
 ctx.restore();ctx.restore();
}
