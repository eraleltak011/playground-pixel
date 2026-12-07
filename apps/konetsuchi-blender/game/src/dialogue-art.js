export const DIALOGUE_CAST=Object.freeze(['keeper','grocer','stationer']);
export const portraitFor=(id,beat=false)=>DIALOGUE_CAST.includes(id)?'./art/dialogue/'+id+'-'+(beat?'expression':'talk')+'.webp':null;
export function mountDialogueArt({doc,chat,img,toggle}){
 let current=null,sprite='',beat=false,enabled=true;
 function refresh(){
  const art=enabled?portraitFor(current,beat):null;
  const src=art||sprite;
  chat.classList.toggle('has-dialogue-portrait',Boolean(art));
  if(src&&img.getAttribute('src')!==src)img.setAttribute('src',src);
  img.dataset.portrait=art?(beat?'expression':'talk'):'sprite';
  toggle.hidden=!portraitFor(current);
  toggle.setAttribute('aria-pressed',String(enabled));
  toggle.textContent=enabled?'元の絵':'立ち絵';
 }
 img.addEventListener('error',()=>{
  if(!sprite||img.dataset.portrait==='sprite')return;
  img.dataset.portrait='sprite';chat.classList.remove('has-dialogue-portrait');
  img.setAttribute('src',sprite);
 });
 toggle.addEventListener('click',()=>{enabled=!enabled;refresh();});
 return {
  speak(id,original){current=id;sprite=original;beat=false;refresh();},
  expression(){if(!current)return;beat=true;refresh();}
 };
}
