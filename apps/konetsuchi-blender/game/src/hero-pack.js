// The hero's seated and bath-towel sprites (Konetsuchi-Hero-Bath-Pack).
// Frames are single images: 192x240 with the foot anchor at [96,211] (2x: 384x480, [192,422]).
// The original atlas is 160x220 with a 199px tall body; the pack's body is 172px, so pack
// frames are scaled up to stand exactly as tall as the original hero at the same `size`.
import {heroPack} from './hero-pack-manifest.js';

const FW=192,FH=240,AX=96,AY=211,ATLAS_H=220,MATCH=199/172;
const images=new Map();
export const hasPack=key=>key in heroPack;
function image(key){
 if(!images.has(key)){const img=new Image();img.src=`./art/hero/${key}.webp`;images.set(key,img);}
 return images.get(key);
}
export function preloadPack(prefix){for(const k of Object.keys(heroPack))if(k.startsWith(prefix))image(k);}
const view=face=>face==='up'?'back':face==='down'?'front':face;

// Pack frame for an outfit, pose and facing. Returns null when the pack has no such frame.
export function packKey(outfit,pose,face,{seated=false}={}){
 const v=view(face);
 if(seated){const k=`${outfit}/sit/${v}`;return hasPack(k)?k:null;}
 if(outfit!=='towel')return null;            // work/casual keep the original animated atlas
 if(pose?.state==='bow')return 'towel/action/bow';
 if(pose?.state==='stretch')return 'towel/action/adjust-head-towel';
 const row=pose?.row??0;
 const k=row?`towel/walk/${v}/0${row}`:`towel/stand/${v}`;
 return hasPack(k)?k:`towel/stand/${v}`;
}
// Draws a pack frame standing on (x,y). Returns false while the image is still loading.
export function drawPack(ctx,key,{x,y,size,night=false,pose=null}){
 const img=image(key);
 if(!img.complete||!img.naturalWidth)return false;
 const k=size/ATLAS_H*MATCH;   // 2x files are drawn into the same 192x240 box
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 if(night)ctx.filter='brightness(.84) saturate(.88)';
 if(pose&&!key.includes('/sit/')){
  ctx.translate(pose.sway||0,-(pose.lift||0));ctx.rotate(pose.lean||0);
  ctx.scale(1,1+(pose.breathe||0)/180);
 }
 ctx.drawImage(img,-AX,-AY,FW,FH);
 ctx.restore();
 return true;
}
