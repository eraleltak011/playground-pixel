const SHAPES={
 steam:'<path d="M5 17c-3-4 4-6 1-10M11 17c-3-4 4-6 1-10M17 17c-3-4 4-6 1-10M3 20h18"/>',
 drop:'<path d="M12 3C9 8 6 11 6 15a6 6 0 0 0 12 0c0-4-3-7-6-12Z M9 15a3 3 0 0 0 2 3"/>',
 star:'<path d="m12 3 2.8 5.6 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.5l6.2-.9Z"/>'
};
export function mountErrandJournal(host,state,go){
 const doc=host.ownerDocument;
 const make=(tag,cls,txt)=>{const el=doc.createElement(tag);el.className=cls;if(txt)el.textContent=txt;return el;};
 const summary=make('summary','errand-summary');
 const title=make('b','errand-caption','町のおつかい手帳');
 const current=make('span','errand-focus');
 const count=make('span','errand-count');
 const content=make('div','errand-content');
 const intro=make('p','errand-intro','気が向いたら、町の人の頼みをひとつ。順番も寄り道も自由。進み具合はこのブラウザに残ります。');
 const list=make('ol','errand-list');const preview=make('div','errand-stamps');
 preview.setAttribute('aria-label','集めた印');
 summary.append(title,count,current); content.append(intro,list,preview);host.replaceChildren(summary,content);
 function render(){
  const qs=state.list();
  count.textContent=`${qs.filter(q=>q.complete).length} / ${qs.length} 印`;
  const active=qs.find(q=>q.progress>0&&!q.complete);
  current.textContent=active?`つぎ：${active.next.place}`:qs.every(q=>q.complete)?'三つのおつかい、完了。':'町の人に声をかけてみよう';
  list.replaceChildren(...qs.map(q=>{
   const row=make('li','errand-row'),head=make('div','errand-heading'),name=make('b','',q.title);
   const label=make('span','errand-phase',q.complete?'完了':q.progress?`進行中 ${q.progress}/${q.steps.length}`:'未開始');
   label.dataset.state=q.complete?'done':q.progress?'active':'new';head.append(name,label);
   row.append(head,make('p','errand-hint',q.complete?`${q.stamp}を手帳に押しました。`:q.next.hint));
   if(q.next){const jump=make('button','errand-jump',`地図ショートカット：${q.next.place}`);
    jump.type='button';jump.addEventListener('click',()=>go(q.next));row.append(jump);}
   return row;
  }));
  preview.replaceChildren(...qs.map(q=>{
   const stamp=make('span',q.complete?'errand-stamp is-earned':'errand-stamp');
   const icon=make('i','errand-symbol');
   icon.innerHTML=`<svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${SHAPES[q.mark]}</svg>`;
   stamp.append(icon,make('span','',q.complete?q.stamp:'未押印'));return stamp;
  }));
 }
 render();
 return render;
}
