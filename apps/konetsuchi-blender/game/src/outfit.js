import {drawVisitorPose} from './visitor-motion.js';
const bathRooms=new Set(['entry','bath','changing','lounge','outdoor','sauna','shop','courtyard','hallway','lab-oblique','lab-top','lab-follow','lab-side','lab-center']);
export function outfitFor(room){return bathRooms.has(room)?'bathwear':'casual';}
// The original robe has specific mask shapes for its towel and sleeves. This
// atlas has its own silhouettes; use its real step frames and sole anchor.
export function drawCasual(ctx,atlas,pose,{x,y,size,face='down',night=false}){
 if(!pose.row&&(Math.abs(pose.left||0)>.04||Math.abs(pose.right||0)>.04||pose.bow>0)){
  drawVisitorPose(ctx,atlas,pose,{x,y,size,face,night,casual:true});return;
 }
 const W=160,H=220,sole=213,k=size/H,col=face==='up'?2:face==='down'?0:1,row=pose.row??0;
 ctx.save();ctx.translate(x,y);ctx.scale((face==='left'?-1:1)*k,k);
 if(night)ctx.filter='brightness(.84) saturate(.88)';
 ctx.translate(pose.sway||0,-(pose.lift||0));ctx.rotate(pose.lean||0);
 ctx.drawImage(atlas,col*W,row*H,W,H,-W/2,-sole,W,H);
 ctx.restore();
}
