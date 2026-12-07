// One projection for painting and touch. Change only the viewing window, not
// the art, walk grid or relative scale of the characters and furniture.
export const PORTRAIT_STAGE={width:900,height:1080};
const clamp=(n,max)=>Math.max(0,Math.min(max,n));
export function stageFrame(camera,{worldWidth,worldHeight,portrait=false,centered=false,foot=[]}){
 if(!portrait)return {...camera,width:worldWidth,height:worldHeight,left:0,top:0,viewW:worldWidth,viewH:worldHeight};
 const {width,height}=PORTRAIT_STAGE;
 if(centered){
  const zoom=Math.max(camera.zoom,width/worldWidth,height/worldHeight);
  const x=clamp(foot[0]-width/zoom*.5,worldWidth-width/zoom);
  const y=clamp(foot[1]-height/zoom*.59,worldHeight-height/zoom);
  return {zoom,x,y,width,height,left:0,top:0,viewW:width,viewH:height};
 }
 // Full-map and alternative camera experiments keep the original framing.
 const fit=Math.min(width/worldWidth,height/worldHeight),viewW=worldWidth*fit,viewH=worldHeight*fit;
 return {...camera,zoom:camera.zoom*fit,width,height,left:(width-viewW)/2,top:(height-viewH)/2,viewW,viewH};
}
export function stageToWorld(frame,x,y){
 const px=x-frame.left,py=y-frame.top;
 if(px<-.00001||py<-.00001||px>frame.viewW+.00001||py>frame.viewH+.00001)return null;
 return [frame.x+px/frame.zoom,frame.y+py/frame.zoom];
}
