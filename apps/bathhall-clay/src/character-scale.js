import {castBounds} from './cast-bounds.js';
import {centerHeroSize} from './lab-camera.js';

const sourceWidth=160, atlasHeight=220;
// Both player outfits measure 200 solid pixels from the crown to the soles,
// with padded source tiles. Preserve the accepted size of the player in E.
const playerSilhouette=200;
const overviewAtlas=132.5, defaultBox=[0,14,sourceWidth,214];
export function playerAtlasSize({centered=false,zoom=1,side=false,lab=false,depth=.5}={}){
 if(centered)return centerHeroSize(zoom);
 if(side)return 128;
 if(lab)return 105+57*Math.max(0,Math.min(1,depth));
 return overviewAtlas;
}
export function npcGeometry(id,playerSize){
 const [left,top,right,sole]=castBounds[id]??defaultBox;
 const visible=playerSize*playerSilhouette/atlasHeight;
 const scale=visible/(sole-top);
 return {
  drawX:-sourceWidth/2*scale,drawY:-sole*scale,
  width:sourceWidth*scale,height:atlasHeight*scale,
  left:(left-sourceWidth/2)*scale,right:(right-sourceWidth/2)*scale,visible
 };
}
export function hitsNpc(dx,dy,geometry){
 // A small touch allowance; never claim the transparent rest of the atlas.
 const pad=4;
 return dx>=geometry.left-pad&&dx<=geometry.right+pad&&dy>=-geometry.visible-pad&&dy<=pad;
}
