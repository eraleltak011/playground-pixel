import {appearance,parts} from './townfolk.js';
const source='./art/townfolk/';
export async function loadFolkArt(loadImage){
 const names=Object.entries(parts).filter(([kind])=>kind!=='gender').flatMap(([kind,variants])=>Object.keys(variants).flatMap(id=>kind==='hair'?['hair-'+id,'back-'+id]:[kind+'-'+id]));
 for(const wear of Object.keys(parts.wear))for(const skin of Object.keys(parts.skin))if(skin!=='peach')names.push('wear-'+wear+'-'+skin);
 for(const kind of ['skin','face','hair','wear'])for(const id of Object.keys(parts[kind]))names.push('side-'+kind+'-'+id);
 for(const wear of Object.keys(parts.wear))for(const layer of ['sleeve','far','near'])names.push('side-'+layer+'-'+wear);
 for(const skin of Object.keys(parts.skin))for(const layer of ['ear','hand'])names.push('side-'+layer+'-'+skin);
 return Object.fromEntries(await Promise.all(names.map(async id=>[id,await loadImage(source+id+'.webp')])));
}
export function drawFolkParts(g,art,recipe,{back=false,moving=false,phase=0}={}){
 const look=appearance(recipe);
 const headBob=moving?Math.sin(phase*2)**2*2:0;
 const body=art['wear-'+look.wear+'-'+look.skin]??art['wear-'+look.wear];
 g.save();g.translate(80,214);g.scale(1.08,.93);g.translate(-80,-214);
 if(body){
  if(moving){
   g.drawImage(body,0,0,160,185,0,-headBob,160,185);
   for(const [x,sign] of [[0,1],[80,-1]]){
    const lift=Math.max(0,Math.sin(phase*sign))*3.8;
    g.drawImage(body,x,181,80,39,x+Math.sin(phase)*sign*1.3,181-lift,80,39);
   }
  }else g.drawImage(body,0,0);
 }
 g.restore();g.save();g.translate(80,14);g.scale(1.12,1.10);g.translate(-80,-14);
 const layer=id=>{const img=art[id];if(img)g.drawImage(img,0,-headBob);};
 layer('hair-'+look.hair);
 layer('skin-'+look.skin);
 if(back)layer('back-'+look.hair);else layer('face-'+look.face);
 g.restore();
}
export const folkView=face=>face==='right'||face==='left'?'profile':face==='up'?'back':'front';
export function drawProfileParts(g,art,recipe,{moving=false,phase=0}={}){
 const look=appearance(recipe),bob=moving?Math.sin(phase)**2*1.7:0,swing=moving?Math.sin(phase):0;
 const layer=(id,x=0,y=0)=>{const im=art['side-'+id];if(im)g.drawImage(im,x,y);};
 g.save();g.translate(80,214);g.scale(1.04,.94);g.translate(-80,-214);
 for(const [name,sign] of [['far',-1],['near',1]]){
  g.save();g.translate(81,153);
  g.rotate(sign*swing*.185);g.translate(-81,-153);
  layer(name+'-'+look.wear,0,-Math.max(0,swing*sign)*4.4);
  g.restore();
 }
 layer('wear-'+look.wear,0,-bob);
 g.save();g.translate(75,103-bob);g.rotate(-swing*.21);g.translate(-75,-103);
 layer('sleeve-'+look.wear);layer('hand-'+look.skin);g.restore();
 g.restore();g.save();g.translate(80,14);g.scale(1.06,1.09);g.translate(-80,-14);
 layer('skin-'+look.skin,0,-bob);
 layer('hair-'+look.hair,0,-bob);
 layer('ear-'+look.skin,0,-bob);
 layer('face-'+look.face,0,-bob);g.restore();
}
export function drawTownfolk(g,art,look,{x,y,size,face='down',night=false,moving=false,gait=0,lean=0,compress=0}){
 const scale=size/220,view=folkView(face);
 g.save();
 g.translate(x,y);g.scale(scale*(face==='left'?-1:1),scale*(1+compress));
 g.rotate(moving?Math.sin(gait)*.015:lean);
 if(night)g.filter='brightness(.83) saturate(.9)';
 g.translate(-80,-214);
 if(view==='profile')drawProfileParts(g,art,look,{moving,phase:gait});
 else drawFolkParts(g,art,look,{back:view==='back',moving,phase:gait});
 g.restore();
}
export function mountParts(host,artPromise){
 const panel=host.querySelector('[data-parts-panel]'), canvas=host.querySelector('canvas'), g=canvas.getContext('2d'), selectors={};
 const names={gender:'性別（設定）',skin:'肌の色',face:'顔',hair:'髪',wear:'服'};
 for(const key of Object.keys(names)){
  const label=document.createElement('label');label.textContent=names[key];
  const select=document.createElement('select');
  for(const [value,copy] of Object.entries(parts[key])){
   const o=document.createElement('option');o.value=value;o.textContent=copy;select.append(o);
  }
  if(key==='gender')select.value='unspecified';
  label.append(select);panel.append(label);selectors[key]=select;
 }
 const dirLabel=document.createElement('label');dirLabel.textContent='向き';
 const direction=document.createElement('select');
 for(const [value,label] of [['down','正面'],['right','右向き'],['left','左向き'],['up','後ろ']]){
  const item=document.createElement('option');item.value=value;item.textContent=label;direction.append(item);
 }
 dirLabel.append(direction);panel.append(dirLabel);
 artPromise.then(art=>{
  if(!art){host.querySelector('[data-parts-status]').textContent='住人パーツを読み込めませんでした。';return;}
  const paint=()=>{
   g.clearRect(0,0,160,220);
   drawTownfolk(g,art,Object.fromEntries(Object.entries(selectors).map(([key,input])=>[key,input.value])),{x:80,y:214,size:220,face:direction.value});
  };
  panel.addEventListener('change',paint);paint();
 }).catch(()=>{});
}
