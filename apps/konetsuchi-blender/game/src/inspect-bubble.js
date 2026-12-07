// A separate inspection panel uses the stage for positioning without interrupting dialogue state.
export function mountInspectBubble(stage){
 const doc=stage.ownerDocument;
 const frame=doc.createElement('section'), caption=doc.createElement('strong');
 const message=doc.createElement('p'), dismiss=doc.createElement('button');
 frame.id='inspect-bubble';
 frame.hidden=true;
 frame.setAttribute('aria-label','調べた結果');
 caption.className='inspect-bubble__title';
 message.className='inspect-bubble__message';
 message.setAttribute('role','status');
 message.setAttribute('aria-atomic','true');
 dismiss.className='inspect-bubble__close';
 dismiss.type='button';
 dismiss.textContent='閉じる';
 dismiss.setAttribute('aria-label','調べた結果を閉じる');
 frame.append(caption,message,dismiss);
 stage.append(frame);

 let opener=null;
 function close({restoreFocus=false}={}){
  if(frame.hidden)return false;
  frame.hidden=true;
  if(restoreFocus&&opener?.isConnected)opener.focus({preventScroll:true});
  opener=null;
  return true;
 }
 dismiss.addEventListener('click',()=>close({restoreFocus:true}));
 frame.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  event.stopPropagation();
  close({restoreFocus:true});
 });

 function show(text,{title='調べた結果'}={}){
  const copy=typeof text==='string'?text.trim():'';
  if(!copy)return false;
  if(frame.hidden)opener=doc.activeElement;
  caption.textContent=title||'調べた結果';
  frame.hidden=false;
  message.textContent=copy;
  if(doc.body.dataset.phoneMode==='on')stage.scrollIntoView({block:'nearest',inline:'nearest'});
  return true;
 }
 return {show,close,isOpen:()=>!frame.hidden};
}
