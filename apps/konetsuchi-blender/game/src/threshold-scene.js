const clamp=n=>Math.max(0,Math.min(1,n));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export function thresholdStyle(from,to,physical=true){
 if(!physical)return 'lantern';
 if(from==='market'||to==='market'||from==='bus'||to==='bus'||from.startsWith('mall-')||to.startsWith('mall-'))return 'glass';
 if(from==='hallway'||to==='hallway'||from==='entry'||to==='entry')return 'noren';
 if(['town','lanes','river'].includes(from)&&['town','lanes','river'].includes(to))return 'lane';
 return 'wood';
}
export function passagePose(phase,progress){
 const t=clamp(progress),travel=phase==='out'?ease(t):ease(t)-1;
 const stride=Math.sin(t*Math.PI*2);
 return {travel,pose:{state:'threshold',row:t<.08||t>.92?0:stride>=0?1:2,lift:1.1*Math.abs(stride),lean:.024*stride}};
}
// Animation and the asynchronous scene swap share a fully covered midpoint.
export function mountThresholdScene(stage,{reduced=()=>false}={}){
 const doc=stage.ownerDocument,veil=doc.createElement('div');
 veil.className='threshold-veil';veil.hidden=true;veil.setAttribute('aria-hidden','true');
 for(const side of ['left','right']){
  const panel=doc.createElement('i');panel.className='threshold-veil__panel threshold-veil__panel--'+side;veil.append(panel);
 }
 stage.append(veil);
 let token=0;
 function close(){
  token++;veil.hidden=true;delete stage.dataset.crossing;delete stage.dataset.crossingKind;
 }
 function transition(kind){
  close();const id=token;
  const animated=!reduced();
  if(animated){veil.hidden=false;stage.dataset.crossingKind=kind;veil.style.setProperty('--cover','0');}
  function run(phase,update){
   if(!animated){update?.(1);return Promise.resolve();}
   const total=phase==='out'?(kind==='lantern'?165:245):kind==='lantern'?210:285;
   stage.dataset.crossing=phase==='out'?'entering':'arriving';
   return new Promise(resolve=>{
    let start=null;
    function tick(ms){
     if(id!==token){resolve();return;}
     start??=ms;
     const q=reduced()?1:clamp((ms-start)/total);
     const coverage=phase==='out'?ease(q):1-ease(q);
     veil.style.setProperty('--cover',String(coverage));
     const open=(1-coverage)*101;
     veil.style.setProperty('--pane-left',(-open)+'%');veil.style.setProperty('--pane-right',open+'%');
     update?.(q);
     if(q<1){doc.defaultView.requestAnimationFrame(tick);return;}
     if(phase==='out')stage.dataset.crossing='through';
     else close();
     resolve();
    }
    doc.defaultView.requestAnimationFrame(tick);
   });
  }
  return {out:update=>run('out',update),in:update=>run('in',update),cancel(){if(token===id)close();}};
 }
 return {transition};
}
