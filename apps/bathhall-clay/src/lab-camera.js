// The playable floor of the oblique bath fits inside this crop throughout the walk.
export const CENTER_CAMERA=Object.freeze({zoom:2.25,anchorX:.5,anchorY:.625,heroHeight:214});
export const centerHeroSize=zoom=>CENTER_CAMERA.heroHeight/zoom;
export function createLabCamera(width,height){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw new RangeError('Invalid lab camera dimensions');
 let mode='fixed',zoom=1,x=0,y=0,gx=0,gy=0,bounded=false;
 const limit=(n,max)=>Math.min(max,Math.max(0,n)),crop=()=>[width/zoom,height/zoom],snapshot=()=>({zoom,x,y});
 function centerOn(px,py){
  const [w,h]=crop();
  if(Number.isFinite(px)){
   const target=px-w*CENTER_CAMERA.anchorX;
   x=gx=bounded?limit(target,width-w):target;
  }
  if(Number.isFinite(py)){
   const target=py-h*CENTER_CAMERA.anchorY;
   y=gy=bounded?limit(target,height-h):target;
  }
  return snapshot();
 }
 function reset(next='fixed',px=width/2,py=height/2,options={}){
  mode=['follow','side','center'].includes(next)?next:'fixed';
  zoom=mode==='center'?(Number.isFinite(options.zoom)?Math.min(4,Math.max(1,options.zoom)):CENTER_CAMERA.zoom):mode==='side'?1.48:mode==='follow'?1.32:1;
  bounded=Boolean(options.bounded);
  if(mode==='center')return centerOn(Number.isFinite(px)?px:width/2,Number.isFinite(py)?py:height/2);
  const [w,h]=crop();
  x=gx=mode!=='fixed'?limit((Number.isFinite(px)?px:width/2)-w*(mode==='side'?.37:.5),width-w):0;
  y=gy=mode!=='fixed'?limit((Number.isFinite(py)?py:height/2)-h*(mode==='side'?.795:.5),height-h):0;
  return snapshot();
 }
 function update(px,py,dt=0,{reduced=false,face='right'}={}){
  if(mode==='fixed')return snapshot();
  if(mode==='center')return centerOn(px,py);
  const [w,h]=crop(),dx=w*.065,dy=h*.07;
  if(mode==='side'&&Number.isFinite(px))gx=limit(px-w*(face==='left'?.64:.36),width-w);
  if(mode==='follow'&&Number.isFinite(px)){
   if(px<gx+w/2-dx)gx=limit(px-w/2+dx,width-w);
   if(px>gx+w/2+dx)gx=limit(px-w/2-dx,width-w);
  }
  if(mode==='follow'&&Number.isFinite(py)){
   if(py<gy+h/2-dy)gy=limit(py-h/2+dy,height-h);
   if(py>gy+h/2+dy)gy=limit(py-h/2-dy,height-h);
  }
  const alpha=reduced?1:1-Math.exp(-limit(Number.isFinite(dt)?dt:0,60)/102);
  x+=(gx-x)*alpha;y+=(gy-y)*alpha;
  if(Math.abs(gx-x)<.22)x=gx;if(Math.abs(gy-y)<.22)y=gy;
  return snapshot();
 }
 return {reset,update,get current(){return snapshot();},get moving(){return x!==gx||y!==gy;},
  screenToWorld(px,py){return [x+px/zoom,y+py/zoom];}};
}
