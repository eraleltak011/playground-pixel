import {motifs} from './fieldnotes.js';
const el=(tag,klass,copy)=>{
 const n=document.createElement(tag);
 if(klass)n.className=klass;if(copy)n.textContent=copy;return n;
};
export function mountFieldnotes(host,notes,visit){
 const summary=host.querySelector('summary');
 const count=el('span','photo-count');
 summary.append(count);
 const inside=el('div','photo-inside');
 const introduction=el('p','photo-intro','同じ町でも、昼と夜ではちがって見える。4つの場所で立ち止まって、粘土の町の写真を集めよう。');
 const completed=el('p','photo-complete','写真帖が完成！ 「こね土町の四景」');
 const notice=el('p','photo-local','写真はこのブラウザに保存されます。いつでも撮り直せます。');
 const gallery=el('ul','photo-grid');
 inside.append(introduction,completed,gallery,notice);host.append(inside);
 const entries=motifs.map(motif=>{
  const li=el('li','photo-card');
  const heading=el('strong','photo-title',motif.title);
  const figure=el('div','photo-frame');
  const image=el('img','photo-image');image.width=400;image.height=225;image.hidden=true;image.alt=motif.title;
  const empty=el('span','photo-empty','未撮影');
  figure.append(image,empty);
  const place=el('span','photo-place',motif.place+' ／ '+motif.landmark);
  const hint=el('span','photo-hint',motif.hint);
  const button=el('button','photo-visit','マップへ');button.type='button';button.setAttribute('aria-label',motif.place+'のマップへ');
  button.addEventListener('click',()=>visit(motif));
  li.append(figure,heading,place,hint,button);gallery.append(li);
  return {motif,image,empty,hint,li};
 });
 return ()=>{
  count.textContent=notes.count+' / '+motifs.length+' 枚';
  completed.hidden=!notes.done;
  for(const {motif,image,empty,hint,li} of entries){
   const photo=notes.get(motif.id);
   image.hidden=!photo;empty.hidden=!!photo;li.dataset.taken=String(!!photo);
   if(photo&&image.getAttribute('src')!==photo.image)image.src=photo.image;
   hint.textContent=photo?motif.caption:motif.hint;
  }
 };
}
