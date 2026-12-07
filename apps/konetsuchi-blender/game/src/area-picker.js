export const AREA_GROUPS=[
 {id:'road',label:'県道エリア',rooms:[['town','県道'],['lanes','裏通り'],['home','自宅'],['market','スーパー'],['pachinko','パチンコ店'],['reuse','リユース店'],['office','古いビル'],['river','川辺の小公園']]},
 {id:'bathhouse',label:'銭湯内',rooms:[['entry','玄関・番台'],['hallway','縁側廊下'],['bath','大浴場'],['changing','脱衣所'],['lounge','休憩所'],['outdoor','露天風呂'],['sauna','サウナ'],['shop','売店'],['courtyard','涼み中庭']]},
 {id:'center',label:'中心地',rooms:[['station','駅・改札'],['mall-food','1F 食品'],['mall-style','2F 服と雑貨'],['mall-books','3F 本とカフェ'],['bus','バス車内']]},
 {id:'test',label:'テスト',rooms:[['lab-oblique','A 斜め固定'],['lab-top','B 真上固定'],['lab-follow','C 真上追従'],['lab-side','D 真横'],['lab-center','E 主人公中心']]}
];
export function mountAreaPicker(host,{activeRoom='town',disabled=false,onRoom=()=>{},availableRooms}={}){
 const doc=host.ownerDocument,uid=host.id, tabs=new Map(),panels=new Map(),rooms=new Map();
 const available=availableRooms?new Set(availableRooms):null;
 const groups=AREA_GROUPS.map(g=>({...g,rooms:g.rooms.filter(([id])=>!available||available.has(id))})).filter(g=>g.rooms.length);
 const make=(tag,cls)=>{const e=doc.createElement(tag);e.className=cls;return e;};
 const row=make('div','area-picker__tabs');row.setAttribute('role','tablist');row.setAttribute('aria-label','エリア');
 host.classList.add('area-picker');host.replaceChildren(row);
 let visible=groups[0].id;
 function selectArea(id,focus=false){
  if(!panels.has(id))return false;
  visible=id;host.dataset.area=id;
  for(const [k,t] of tabs){const selected=k===id;t.setAttribute('aria-selected',String(selected));t.tabIndex=selected?0:-1;panels.get(k).hidden=!selected;}
  if(focus)tabs.get(id).focus();return true;
 }
 for(const g of groups){
  const t=make('button','area-picker__tab');t.type='button';t.id=uid+'-tab-'+g.id;t.dataset.area=g.id;t.textContent=g.label;
  t.setAttribute('role','tab');t.setAttribute('aria-controls',uid+'-panel-'+g.id);t.addEventListener('click',()=>selectArea(g.id));row.append(t);tabs.set(g.id,t);
  const p=make('div','area-picker__list');p.id=uid+'-panel-'+g.id;p.dataset.areaPanel=g.id;p.hidden=true;
  p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',t.id);panels.set(g.id,p);host.append(p);
  for(const [id,label] of g.rooms){const b=make('button','area-picker__room');b.type='button';b.dataset.room=id;b.textContent=label;b.disabled=disabled;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>onRoom(id));p.append(b);rooms.set(id,{b,g:g.id});}
 }
 const tabList=[...tabs.values()];
 host.addEventListener('keydown',e=>{
  const here=tabList.indexOf(e.target),k=e.key;
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(k))return;
  e.stopPropagation();if(here<0)return;
  e.preventDefault();
  const i=k==='Home'?0:k==='End'?groups.length-1:(here+(k==='ArrowLeft'||k==='ArrowUp'?-1:1)+groups.length)%groups.length;
  selectArea(groups[i].id,true);
 });
 function setActive(id){
  if(!rooms.has(id))return false;
  for(const [k,{b}] of rooms){b.setAttribute('aria-pressed',String(k===id));if(k===id)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');}
  const g=rooms.get(id).g;if(visible!==g)selectArea(g,panels.get(visible)?.contains(doc.activeElement)??false);return true;
 }
 selectArea(visible);setActive(activeRoom);
 return {roomButtons:[...rooms.values()].map(({b})=>b),selectArea,setActive,setDisabled(x){for(const {b} of rooms.values())b.disabled=!!x;}};
}
