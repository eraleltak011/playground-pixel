const key='konetsuchi-fieldnotes-v1';
export const motifs=Object.freeze([
 {id:'river-day',room:'river',spot:'river-edge',tone:'day',title:'川の向こうまで',place:'川辺の小公園',landmark:'川を望む手すり',hint:'裏通りのいちばん奥。昼の川と田んぼ。',caption:'川の先に、田んぼの緑がつづく。'},
 {id:'lantern-night',room:'courtyard',spot:'lantern',tone:'night',title:'湯上がりの灯り',place:'涼み中庭',landmark:'石灯籠',hint:'縁側廊下から中庭へ。夜の石灯籠。',caption:'湯屋の灯りが石ににじむ。'},
 {id:'bus-window',room:'bus',spot:'window',tone:null,title:'バスから見えた町',place:'町内バス',landmark:'田んぼが見える窓',hint:'湯屋前か中央駅から乗って、窓辺へ。',caption:'見慣れた県道が、窓の向こうへ。'},
 {id:'cafe-books',room:'mall-books',spot:'book',tone:null,title:'三階の寄り道',place:'駅前モール 3F',landmark:'新刊の台',hint:'駅と別の入口からモールへ。奥のエスカレーターで三階に。',caption:'次のバスまで、あと一ページ。'}
].map(Object.freeze));

const validPhoto=p=>typeof p?.image==='string'&&p.image.length<130000&&/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(p.image)&&(p.tone==='day'||p.tone==='night');
export const motifIn=room=>motifs.find(m=>m.room===room);
export function frameAt({room,cell,map,tone,ready}={}){
 const motif=motifIn(room);
 if(!motif||!ready||!cell)return null;
 const target=map?.spots?.find(s=>s.id===motif.spot)?.at;
 if(!target||target[0]!==cell[0]||target[1]!==cell[1])return null;
 return {motif,available:!motif.tone||motif.tone===tone};
}
export function createFieldnotes(storage){
 const photos=new Map();
 try{
  const saved=JSON.parse(storage?.getItem(key)??'{}')??{};
  for(const motif of motifs){
   const p=saved[motif.id];
   if(validPhoto(p)&&(!motif.tone||motif.tone===p.tone))photos.set(motif.id,{image:p.image,tone:p.tone});
  }
 }catch{}
 return {
  get:id=>photos.get(id),get count(){return photos.size;},get done(){return photos.size===motifs.length;},
  capture(context,image){
   const f=frameAt(context),p={image,tone:context?.tone};
   if(!f?.available||!validPhoto(p))return null;
   const id=f.motif.id,replaced=photos.has(id);
   photos.set(id,p);
   let saved=false;
   try{if(storage){storage.setItem(key,JSON.stringify(Object.fromEntries(photos)));saved=true;}}catch{}
   return {motif:f.motif,replaced,saved,done:photos.size===motifs.length};
  }
 };
}
export function makeSnapshot(source,sheet){
 sheet.width=400;
 sheet.height=Math.round(sheet.width*source.height/source.width);
 const context=sheet.getContext('2d');
 if(!context)return '';
 context.drawImage(source,0,0,sheet.width,sheet.height);
 return sheet.toDataURL('image/webp',.82);
}
