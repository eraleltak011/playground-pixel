export const PROFILES=[
 {id:'tap',label:'タップ中心',hint:'床をタップして移動。方向ボタンは表示しません。'},
 {id:'dpad',label:'大きめ十字キー',hint:'方向ボタンを長押しして移動。床タップも使えます。'},
 {id:'guide',label:'見どころ案内',hint:'見どころを選んで移動。方向ボタンと床タップも使えます。'}
];
export function mountControlPresets(host,{body=host?.ownerDocument.body,initial='guide'}={}){
 const doc=host.ownerDocument, uid=host.id, controls=new Map(), open=new Map();
 const el=(tag,cls)=>{const node=doc.createElement(tag);node.className=cls;return node;};
 const group=el('div','control-presets__buttons'), details=el('div','control-presets__details'),
 hint=el('p','control-presets__hint'), disclosure=el('button','control-presets__disclosure');
 group.setAttribute('role','group');group.setAttribute('aria-label','操作UIを比較');group.setAttribute('aria-describedby',uid+'-hint');
 hint.id=uid+'-hint';hint.setAttribute('aria-live','polite');
 disclosure.type='button';disclosure.setAttribute('aria-controls','spots');
 let id='guide';host.classList.add('control-presets');details.append(hint,disclosure);host.replaceChildren(group,details);
 function apply(){
  const preset=PROFILES.find(x=>x.id===id),expanded=id==='guide'||!!open.get(id);
  body.dataset.controlPreset=id;body.dataset.controlLandmarks=expanded?'open':'closed';
  for(const [k,b] of controls)b.setAttribute('aria-pressed',String(k===id));
  hint.textContent=preset.hint;disclosure.hidden=id==='guide';disclosure.setAttribute('aria-expanded',String(expanded));
  disclosure.textContent=expanded?'見どころを隠す':'見どころを表示';
 }
 function select(next){
  if(!controls.has(next))return;
  const focused=doc.activeElement;
  id=next;apply();
  if(body.dataset.lab==='true'&&(focused===disclosure&&disclosure.hidden||id==='tap'&&focused?.closest?.('.pad')||body.dataset.controlLandmarks==='closed'&&focused?.closest?.('#spots')))controls.get(id).focus();
 }
 for(const v of PROFILES){
  const b=el('button','control-presets__choice');b.type='button';b.textContent=v.label;b.dataset.preset=v.id;
  b.addEventListener('click',()=>select(v.id));group.append(b);controls.set(v.id,b);
 }
 disclosure.addEventListener('click',()=>{open.set(id,!open.get(id));apply();});
 host.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  e.stopPropagation();const i=PROFILES.findIndex(x=>controls.get(x.id)===e.target);if(i<0)return;
  e.preventDefault();const key=e.key,j=key==='Home'?0:key==='End'?2:(i+(['ArrowLeft','ArrowUp'].includes(key)?2:1))%3;
  select(PROFILES[j].id);controls.get(PROFILES[j].id).focus();
 });
 select(controls.has(initial)?initial:'guide');
 return {setPreset:select,get preset(){return id;}};
}
