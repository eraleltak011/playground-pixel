// Reflect existing gameplay buttons rather than copying game rules into a second UI.
export const PHONE_PRIMARY_ACTIONS=Object.freeze([
 ['ride','#bus-board'],['portal','#door-use'],['passage','#passage-links button'],
 ['story','#lost-tell'],['errand','#cast-quest'],['errand-item','#errand-prop'],['market','#market-use'],
 ['facility','#facility-use'],['road','#road-use'],['wardrobe','#wardrobe'],['prop','#prop-toggle'],
 ['event','#neighborhood-event'],['photo','#photo-capture'],
 ['townfolk','#folk-talk'],['cast','#cast-talk'],['water','#interact'],['inspect','#inspect-action']
]);
export function initialPhoneMode(value, portrait){
 return value==='phone'||(value!=='classic'&&!!portrait);
}
export function primaryPhoneAction(visible){
 return PHONE_PRIMARY_ACTIONS.find(([id,selector])=>visible(selector,id))??null;
}
export function mountPhoneMode({doc, win, available=()=>true,onChange=()=>{}}){
 const toggle=doc.querySelector('#phone-toggle'),tray=doc.querySelector('#phone-pad');
 const use=doc.querySelector('#phone-use'),label=use.querySelector('strong');
 const query=win.matchMedia('(max-width: 620px) and (orientation: portrait)');
 const shortcuts=doc.querySelector('#map-shortcuts'),jump=doc.querySelector('#phone-shortcuts');
 const stageDialogue=doc.querySelector('#stage-dialogue');
 const boxes=['cast','folk'].map(id=>[doc.querySelector('#'+id+'-chat'),doc.querySelector('#'+id+'-anchor')]);
 let pref=new URL(win.location.href).searchParams.get('mode'),previous=null,wasOn=null;
 function closeShortcuts(){if(wasOn&&shortcuts)shortcuts.open=false;}
 if(jump&&shortcuts){
  shortcuts.addEventListener('toggle',()=>jump.setAttribute('aria-expanded',String(shortcuts.open)));
  jump.addEventListener('click',()=>{
   shortcuts.open=!shortcuts.open;
   if(shortcuts.open){
    const summary=shortcuts.querySelector('summary');
    summary.focus({preventScroll:true});summary.scrollIntoView({block:'nearest'});
   }
  });
 }
 function target(){
  if(!available('game'))return null;
  const selected=primaryPhoneAction((selector,id)=>{
   const node=doc.querySelector(selector);
   return node&&!node.disabled&&!node.closest('[hidden]')&&available(id);
  });
  return selected?doc.querySelector(selected[1]):null;
 }
 function update(){
  if(tray.hidden)return;
  const button=target(), text=button?.textContent.trim()||'しらべる';
  if(previous?.button===button&&previous?.text===text)return;
  previous={button,text};use.disabled=!button;label.textContent=text;
  use.setAttribute('aria-label','A：'+text);
 }
 function apply(){
  const on=initialPhoneMode(pref,query.matches);
  if(!on&&tray.contains(doc.activeElement))toggle.focus({preventScroll:true});
  doc.body.dataset.phoneMode=on?'on':'off';
  tray.hidden=!on;toggle.setAttribute('aria-pressed',String(on));
  toggle.textContent=on?'通常表示':'スマホ縦持ち';
  if(on!==wasOn){
   if(shortcuts)shortcuts.open=!on;
   for(const [box,anchor] of boxes)if(box&&anchor&&stageDialogue){
    const focus=box.contains(doc.activeElement)?doc.activeElement:null;
    if(on)stageDialogue.append(box);else anchor.after(box);
    focus?.focus({preventScroll:true});
   }
   wasOn=on;onChange(on);
  }
  if(on){previous=null;update();}
 }
 toggle.addEventListener('click',()=>{
  pref=tray.hidden?'phone':'classic';
  const url=new URL(win.location.href);url.searchParams.set('mode',pref);
  win.history.replaceState(win.history.state,'',url);apply();
 });
 query.addEventListener('change',apply);
 use.addEventListener('click',()=>{const button=target();if(button)button.click();update();});
 return {apply,update,closeShortcuts};
}
