// The contacts notebook deliberately records conversations, not merely entering a room.
const SAVE_KEY='konetsuchi-people-met-v1';
const preferred=['road','bathhouse','center'];

function getStorage(storage){
 if(storage!==undefined)return storage;
 try{return globalThis.localStorage;}catch{return null;}
}
function readMet(storage){
 try{
  const loaded=JSON.parse(storage?.getItem(SAVE_KEY)??'[]');
  return new Set(Array.isArray(loaded)?loaded.filter(x=>typeof x==='string'):[]);
 }catch{return new Set();}
}
function catalog(cast,areas){
 const byRoom=new Map(),fallback={id:'other',label:'その他',rooms:[]};
 const ordered=preferred.flatMap(id=>areas.filter(group=>group.id===id));
 const testRooms=new Set(areas.filter(group=>group.id==='test').flatMap(group=>group.rooms.map(([room])=>room)));
 for(const group of ordered)for(const [room,label] of group.rooms)byRoom.set(room,{group:group.id,label});
 const people=[],ids=new Set();
 for(const [room,actor] of Object.entries(cast)){
  if(testRooms.has(room)||!actor||typeof actor.id!=='string'||!actor.id||!actor.name||ids.has(actor.id))continue;
  ids.add(actor.id);
  const place=byRoom.get(room);
  if(!place&&!ordered.length)fallback.rooms.push([room,actor.location??room]);
  people.push({room,id:actor.id,name:actor.name,art:actor.art,area:place?.group??ordered[0]?.id??fallback.id,location:place?.label??actor.location??room});
 }
 return {people,groups:ordered.length?ordered:[fallback]};
}
export function mountPeople(host,{cast={},areas=[],go=()=>{},storage}={}){
 const doc=host.ownerDocument,save=getStorage(storage),met=readMet(save),{people,groups}=catalog(cast,areas);
 const filters=[{id:'all',label:'すべて'},...groups];
 const make=(tag,cls,txt)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
 const uid=host.id||'people',summary=make('summary','people__summary');
 const headline=make('span','people__headline','人一覧'),subhead=make('small','people__summary-sub','こね土町で出会う人たち');
 const titles=make('span','people__titles'),count=make('span','people__count');count.setAttribute('aria-live','polite');count.setAttribute('aria-atomic','true');
 titles.append(headline,subhead);summary.append(titles,count);host.classList.add('people');
 const panel=make('div','people__panel'),filter=make('div','people__areas');
 filter.setAttribute('role','group');filter.setAttribute('aria-label','人一覧をエリアで絞り込む');
 const list=make('ul','people__list');list.id=uid+'-list';list.setAttribute('role','list');
 const empty=make('p','people__empty','このエリアにはまだ掲載されている人がいません。');
 const areaButtons=new Map(),cards=new Map(),valid=new Set(people.map(p=>p.id));
 let area='all',room=null;
 function redraw(){
  for(const [key,b] of areaButtons)b.setAttribute('aria-pressed',String(key===area));
  let shown=0;
  for(const [id,info] of cards){
   const visible=area==='all'||info.person.area===area,isMet=met.has(id),here=info.person.room===room;
   info.item.hidden=!visible;info.item.dataset.met=String(isMet);info.badge.textContent=isMet?'会った':'まだ';
   info.item.dataset.here=String(here);info.here.hidden=!here;
   if(visible)shown++;
  }
  empty.hidden=shown!==0;
  const total=people.reduce((n,p)=>n+Number(met.has(p.id)),0);
  const text=total+'/'+people.length+'人と会話';
  if(count.textContent!==text)count.textContent=text;
 }
 function selectArea(key){
  if(!areaButtons.has(key))return false;
  area=key;redraw();return true;
 }
 for(const group of filters){
  const b=make('button','people__area',group.label);b.type='button';b.dataset.peopleArea=group.id;b.setAttribute('aria-controls',list.id);
  b.addEventListener('click',()=>selectArea(group.id));areaButtons.set(group.id,b);filter.append(b);
 }
 for(const person of people){
  const item=make('li','people__card');item.dataset.person=person.id;item.dataset.room=person.room;
  const portrait=make('div','people__portrait');portrait.setAttribute('aria-hidden','true');
  portrait.append(make('span','people__portrait-fallback',Array.from(String(person.name)).slice(0,2).join('')));
  if(typeof person.art==='string'&&person.art){
   const img=make('img','people__image');img.alt='';img.loading='lazy';img.decoding='async';img.width=44;img.height=50;
   img.addEventListener('error',()=>{img.hidden=true;});img.src=person.art;portrait.append(img);
  }
  const text=make('div','people__identity'),name=make('strong','people__name',person.name);
  const detail=make('div','people__location'),place=make('span','people__place',person.location),here=make('small','people__here','現在地');
  here.hidden=true;detail.append(place,here);text.append(name,detail);
  const tools=make('div','people__actions'),badge=make('span','people__badge'),visit=make('button','people__visit','場所へ');
  visit.type='button';visit.dataset.peopleGo=person.room;visit.setAttribute('aria-label',person.location+'へ移動');
  visit.addEventListener('click',()=>{if(go(person.room)!==false)host.open=false;});
  tools.append(badge,visit);item.append(portrait,text,tools);cards.set(person.id,{person,item,badge,here});list.append(item);
 }
 const foot=make('p','people__foot','話しかけると「会った」に変わります。');
 panel.append(filter,list,empty,foot);host.replaceChildren(summary,panel);
 filter.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  const buttons=[...areaButtons.values()],i=buttons.indexOf(e.target);if(i<0)return;
  e.preventDefault();e.stopPropagation();
  const j=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1)+buttons.length)%buttons.length;
  buttons[j].focus();selectArea(buttons[j].dataset.peopleArea);
 });
 host.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))e.stopPropagation();});
 redraw();
 return {
  meet(actorId){
   if(!valid.has(actorId)||met.has(actorId))return false;
   met.add(actorId);try{save?.setItem(SAVE_KEY,JSON.stringify([...met]));}catch{}
   redraw();return true;
  },
  setRoom(next){
   room=next;
   redraw();
  }
 };
}
