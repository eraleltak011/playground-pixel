import {blenderAnchors} from './blender-art.js';
import {centerHeroSize} from './lab-camera.js';
import {ROOM_ZOOM} from './walk-camera.js';

export const scaleRoom='mall-style';
export const fixtures=Object.freeze({
 shelf:Object.freeze({id:'scale-shelf',label:'小物棚',height:141,art:'./art/mall-scale-shelf.webp',copy:'棚板の高さと、上の段に手が届きそうかを見る。'}),
 door:Object.freeze({id:'scale-door',label:'試着室の扉',height:148,art:'./art/mall-scale-door.webp',copy:'扉枠の頭上の余白と、取っ手の高さを見る。'}),
});
export const scaleProfiles=Object.freeze({
 'mall-style':{title:'服屋の縮尺チェック',steps:fixtures},
 entry:{title:'玄関・番台の縮尺チェック',steps:{
  counter:{id:'counter',label:'番台のカウンター',copy:'主人公と番台さんの高さはそのまま。低くした天板と、呼び鈴までの距離を確認。'},
  doorway:{id:'noren',label:'のれんの入口',copy:'通り抜ける場所は同じ。扉枠とのれん下の余白を確認。'},
  cubbies:{id:'shoe-shelf',label:'靴棚',copy:'履物を出し入れしやすい高さに収めた二段の棚。'}
 }},
 hallway:{title:'縁側廊下の縮尺チェック',steps:{
  thresholds:{id:'bath-door',label:'色違いののれん',copy:'4つの枠を低くし、布の下に頭が通る余白を残す。赤いのれんの前で見比べる。'},
  postcards:{id:'postcards',label:'絵はがき棚',copy:'棚の上段を下げ、手前からはがきをめくれる高さに。'}
 }},
 changing:{title:'脱衣所の縮尺チェック',steps:{
  basketRack:{id:'baskets',label:'籐かご棚',art:'./art/changing-scale-rack.webp',copy:'主人公が手を伸ばしやすい低い棚に。かごに札をかける遊びはそのまま。'},
  sittingBench:{id:'scale-changing-bench',label:'檜の腰掛け',art:'./art/changing-scale-bench.webp',copy:'座面をひざに近い高さに。通路の幅と足元はそのまま。'},
  exit:{id:'entry',label:'のれん口',copy:'開口を確認。廊下へ戻る位置と、表から見えるのれんは変えていません。'}
 }},
 lounge:{title:'休憩所の縮尺チェック',steps:{
  teaStand:{id:'tea',label:'茶器の座卓',art:'./art/lounge-scale-tea.webp',copy:'天板を低くして、急須と湯のみを手に持てそうな大きさに。'},
  cushionBench:{id:'bench',label:'藍の座布団の腰掛け',art:'./art/lounge-scale-bench.webp',copy:'座面を低く。座布団と畳の通り道はそのまま。'},
  fridge:{id:'milk',label:'牛乳冷蔵庫',copy:'取っ手と瓶の高さを確認。冷蔵庫は元のまま。'}
 }},
 bus:{title:'町内バス車内の縮尺チェック',steps:{
  stopControl:{id:'stop-button',label:'黄色い手すりの降車ボタン',art:'./art/bus-scale-stop.webp',copy:'肩の近くまで下げて、立ったまま押しやすく。降車口と通路の段差は同じ。'},
  seatBank:{id:'scale-bus-seat',label:'緑の長い座席',copy:'座面の高さと通路の幅を確認。'},
  rearSteps:{id:'rear',label:'後ろの小さな段',copy:'通路の段差と手すりを確認。'},
  exit:{id:'alight',label:'ガラスの降り口',copy:'足元の黄色い段と、降りる位置を確認。'}
 }},
 'mall-books':{title:'駅前モール3Fの縮尺チェック',steps:{
  bookTable:{id:'book',label:'新刊の台',art:'./art/mall-books-scale-table.webp',copy:'新刊を手に取りやすく、台を低くしました。窓辺の席は元のまま。'},
  cafe:{id:'cafe',label:'コーヒーカウンター',copy:'カップと受け取り台の高さを確認。'},
  seats:{id:'window-seat',label:'窓辺のカフェ席',copy:'椅子と丸いテーブルの高さを確認。'},
  shelves:{id:'shelves',label:'壁の本棚',copy:'下の段の背表紙と、手前の通路を確認。'},
  stairs:{id:'stairs-down',label:'2階へのエスカレーター',copy:'下り口の幅と2階への移動を確認。'}
 }},
 'mall-food':{title:'駅前モール1Fの縮尺チェック',steps:{
  gift:{id:'gift-box',label:'手みやげの島棚',art:'./art/mall-food-scale-island.webp',copy:'手前の島棚を低くして、リボンの箱を選びやすく。試食台と通路はそのまま。'},
  pastry:{id:'samples',label:'焼き菓子のガラスケース',copy:'ガラスケースの高さと試食の位置を確認。'},
  arcade:{id:'arcade',label:'窓のある奥通路',copy:'ガラス扉の高さと向こう側の通路を確認。'},
  upstairs:{id:'stairs-up',label:'2階へのエスカレーター',copy:'乗り口の幅を確認し、服と雑貨のフロアへ。'},
  exit:{id:'station-door',label:'駅コンコースへの出入口',copy:'広い敷居の幅と駅への戻り道を確認。'}
 }},
 station:{title:'こね土中央駅の縮尺チェック',steps:{
  waitingBench:{id:'window-bench',label:'窓辺の待合ベンチ',art:'./art/station-scale-bench.webp',copy:'座面を低くして、待ち時間に腰を掛けやすく。窓の景色はそのまま。'},
  gates:{id:'ticket-gates',label:'緑の改札',art:'./art/station-scale-gates.webp',copy:'読み取り部を少し低く。点字ブロックと通れる範囲は変更していません。'},
  bento:{id:'bento',label:'駅弁の売店',copy:'手前の台と木箱の高さを確認。'},
  board:{id:'departures',label:'発車案内',copy:'頭上の表示を実際に開いて確認。'},
  mall:{id:'mall-door',label:'駅前モールの連絡口',copy:'改札とは別の入口から食品フロアへ進めます。'},
  bus:{id:'bus-door',label:'バス乗り場への敷居',copy:'駅前の敷居を見比べ、町へ戻るバスに乗れます。'}
 }},
 river:{title:'川辺の小公園の縮尺チェック',steps:{
  parkBench:{id:'bench',label:'川辺の木のベンチ',copy:'座面の高さと砂利道との間隔を確認。'},
  rail:{id:'river-edge',label:'川を望む手すり',copy:'手すりを越えずに、川を眺める位置と高さを確認。'},
  notice:{id:'notice',label:'公園のお知らせ箱',art:'./art/river-scale-notice.webp',copy:'掲示と取っ手が見やすくなるよう、木の支柱を低くしました。'},
  passage:{id:'river-entry',label:'裏通り側の小道',copy:'石の区切りと、裏通りへ戻る位置を確認。'}
 }},
 office:{title:'古い事務所の縮尺チェック',steps:{
  phoneDesk:{id:'phone',label:'朱色の電話と机',art:'./art/office-scale-desk.webp',copy:'机を低くして、受話器に手が届く高さに。電話の留守録はそのまま。'},
  filing:{id:'directory',label:'書類棚',copy:'引き出しの高さと足元を確認。'},
  frosted:{id:'back-door',label:'すりガラスの扉',art:'./art/office-scale-door.webp',copy:'枠と取っ手を低くして、頭上に余白を。奥はこれまで通り開きません。'},
  threshold:{id:'lanes-door',label:'事務所の敷居',copy:'裏通りへの戻り口を確認。'}
 }},
 reuse:{title:'リユース店の縮尺チェック',steps:{
  radio:{id:'radio',label:'木箱のラジオ',art:'./art/reuse-scale-radio.webp',copy:'ラジオ台を低くしてつまみに手を伸ばしやすく。放送はそのまま。'},
  shelves:{id:'shelves',label:'器と毛糸の棚',copy:'茶器と下段の高さを確認。'},
  records:{id:'records',label:'レコード箱',copy:'箱の縁とレコードの取りやすさを確認。'},
  counter:{id:'counter',label:'古いレジ台',copy:'天板と呼び鈴の高さを確認。'},
  threshold:{id:'lanes-door',label:'裏通りへの敷居',copy:'開き口と戻る位置を確認。'}
 }},
 pachinko:{title:'ランプ展示室の縮尺チェック',steps:{
  frontStools:{id:'scale-front-stools',label:'手前の赤い丸椅子',copy:'入口側は造り付けの台との間隔を確認。椅子と通路はそのまま。'},
  rearStools:{id:'scale-rear-stools',label:'奥の赤い丸椅子',art:'./art/gallery-scale-rear.webp',copy:'奥の4脚も低くしました。展示台の灯りとは別に新旧を切り替えられます。'},
  cabinet:{id:'demo',label:'ランプの展示台',copy:'展示台の高さと灯りを確認。ランプの点灯だけの展示です。'},
  glazed:{id:'glass',label:'古いガラス台',copy:'ガラスの縁の高さをキャラと見比べる。'},
  threshold:{id:'lanes-door',label:'裏通りへの敷居',copy:'幅と段差を確認。元の出入口から裏通りに戻れます。'}
 }},
 market:{title:'ミニスーパーの縮尺チェック',steps:{
  checkout:{id:'checkout',label:'木のレジ台',art:'./art/market-scale-checkout.webp',copy:'主人公の手が届くように天板とレジを下げました。紙袋を受け取る位置は同じ。'},
  produce:{id:'produce',label:'青果棚',copy:'箱の角と野菜の高さを確認し、実際にかごに入れられます。'},
  bread:{id:'bread',label:'窓辺のパン棚',copy:'下の棚と、取りやすい位置のパンを確認。'},
  milk:{id:'milk',label:'牛乳冷蔵庫',copy:'扉の取っ手と瓶の高さを確認。'},
  threshold:{id:'town-door',label:'店先の敷居',copy:'入口の幅と、県道の自動ドアにつながる帰り道を確認。'}
 }},
 lanes:{title:'裏通りの縮尺チェック',steps:{
  officeDoor:{id:'scale-office-handle',label:'古い事務所のドア',art:'./art/lanes-scale-office.webp',copy:'丸い取っ手を下げて手が届く位置に。敷居と入口の判定は同じ。'},
  reuseDoor:{id:'scale-reuse-handle',label:'リユース店のガラス戸',art:'./art/lanes-scale-reuse.webp',copy:'ガラス戸の取っ手を下げました。扉幅と店内への移動はそのまま。'},
  exhibitDoor:{id:'pachinko-door',label:'展示室のガラス戸',copy:'入口の幅と段差を確認。'},
  bicycle:{id:'bicycle',label:'店先の自転車',copy:'サドルと前かごの高さ、手前の通り道を確認。'},
  flowerBed:{id:'flowerbed',label:'あじさいの花壇',copy:'石の囲いと手前の通路を確認。'}
 }},
 town:{title:'県道沿いの縮尺チェック',steps:{
  bathThreshold:{id:'bath-door',label:'銭湯ののれん',copy:'石段と、のれん下の頭上の余白を確認。'},
  marketThreshold:{id:'market-door',label:'スーパーの自動ドア',copy:'入口の幅と取っ手の位置を確認。'},
  vendor:{id:'scale-vendor',label:'青い自販機',art:'./art/town-scale-vendor.webp',copy:'背を詰めて低い位置にボタンを。取出口の光も実物の位置に合わせました。'},
  busSeat:{id:'bus-stop',label:'バス停のベンチ',copy:'座面と時刻表の高さを確認。'}
 }},
 courtyard:{title:'涼み中庭の縮尺チェック',steps:{
  verandaBench:{id:'bench',label:'軒下の木の腰掛け',art:'./art/courtyard-scale-bench.webp',copy:'座面と手ぬぐいを少し低く。石畳と風鈴の位置はそのまま。'},
  gardenGate:{id:'scale-garden-gate',label:'庭の木戸',copy:'頭上の余白と取っ手の位置を確認。木戸は背景で、廊下への出入口は手前の石段。'},
  windChime:{id:'wind-chime',label:'軒下の風鈴',copy:'風鈴と短冊の高さを確認。従来どおりここで鳴らせます。'},
  stoneLight:{id:'lantern',label:'石灯籠',copy:'石灯籠は元の高さ。火袋と足元の広さを見比べる。'},
  entrance:{id:'entry',label:'中庭の石段',copy:'石段の幅と廊下への帰り道を確認。'}
 }},
 shop:{title:'売店の縮尺チェック',steps:{
  counter:{id:'counter',label:'レジのカウンター',art:'./art/shop-scale-counter.webp',copy:'天板を低くして、駄菓子の瓶やレジに手を伸ばしやすく。しずさんの背丈と通路はそのまま。'},
  candy:{id:'candy',label:'駄菓子棚',copy:'駄菓子のびんと棚板の高さを確認。'},
  cooler:{id:'milk',label:'牛乳冷蔵庫',copy:'取っ手と手前の通路を確認。瓶を照らす灯りはそのまま。'},
  towels:{id:'towels',label:'タオルの棚',copy:'畳んだタオルに手を伸ばしやすいか確認。'},
  entrance:{id:'entry',label:'売店の入口',copy:'敷居の幅と縁側廊下へ戻る位置を確認。'}
 }},
 sauna:{title:'サウナの縮尺チェック',steps:{
  sideTier:{id:'side-bench',label:'右の二段ベンチ',art:'./art/sauna-scale-side.webp',copy:'手前の腰掛けを低くして、足をかけやすい高さに。通路の幅はそのまま。'},
  rearTier:{id:'rear-bench',label:'奥の二段ベンチ',art:'./art/sauna-scale-rear.webp',copy:'上下の座面を低く。杉板と足元の灯りはそのまま。'},
  heater:{id:'stove',label:'石のストーブと木柵',copy:'石の高さと、柵の外を歩くときの距離を確認。'},
  instruments:{id:'timer',label:'砂時計と温度計',copy:'壁掛けの位置を確認。'},
  entrance:{id:'entry',label:'サウナの入口',copy:'柱の間を確認。廊下への戻り口は同じです。'}
 }},
 outdoor:{title:'露天風呂の縮尺チェック',steps:{
  step:{id:'entry',label:'入口の石段',copy:'段差と左右の柱の間隔を、廊下につながる実際の入口で確認。'},
  tubRim:{id:'stone-bath',label:'岩の湯船の縁',copy:'岩の高さと横を通る幅を確認。岩と流れる湯はそのまま。'},
  gardenDoor:{id:'gate',label:'庭の木戸',copy:'取っ手と頭上の余白を確認。この木戸は景色の一部で、廊下へ戻るのは手前の石段。'},
  gardenBench:{id:'bench',label:'手ぬぐいのある腰掛け',art:'./art/outdoor-scale-bench.webp',copy:'座面を低くして、手ぬぐいと手桶も取りやすく。石畳と通り道は同じです。'}
 }},
 bath:{title:'大浴場の縮尺チェック',steps:{
  stool:{id:'scale-stool',label:'洗い場の腰掛け',art:'./art/bath-scale-stool.webp',copy:'腰掛けを低くして、立ったときの膝との位置関係を見る。'},
  mirror:{id:'wash',label:'洗い場の鏡',art:'./art/bath-scale-mirror.webp',copy:'縦長の鏡を、腰掛けて使う洗い場に合うコンパクトな形に。'},
  pool:{id:'large',label:'主浴槽の縁',copy:'縁に並んで確認。今回、湯船の形と水面は変えていません。'}
 }}
});
const curtainIds=new Set(['outdoor-door','changing-door','bath-door','lounge-door']);
export function hallwayCurtainHit(spot,adjusted){
 if(!spot.hit||!adjusted||!curtainIds.has(spot.id))return spot.hit;
 return [spot.hit[0],.328,spot.hit[2],spot.hit[3]];
}
export const hallwayPostcardAnchor=adjusted=>adjusted?[710,408]:null;
export const entryBellAnchor=()=>blenderAnchors.entryBell;
export const changingTagAnchor=adjusted=>adjusted?[318,429]:[318,373];
export const loungeTeaAnchor=adjusted=>adjusted?[455,331]:[466,279];
export const townVendAnchor=(adjusted,original)=>!original?null:adjusted?[original[0],original[1]+7]:original;
export const reuseRadioAnchor=adjusted=>adjusted?[525,378]:null;
export const officePhoneAnchor=adjusted=>adjusted?[1046,350]:null;
export const officePhoneHit=(spot,adjusted)=>spot.hit&&adjusted&&spot.id==='phone'?[spot.hit[0],.374,spot.hit[2],.480]:spot.hit;
export const mallBookAnchor=adjusted=>adjusted?[447,423]:null;
export const busStopAnchor=adjusted=>adjusted?[956,441]:null;
export const busStopHit=(spot,adjusted)=>spot.hit&&adjusted&&spot.id==='stop-button'?[.643,.504,.685,.580]:spot.hit;
export const worldHeroHeight=centerHeroSize(ROOM_ZOOM[scaleRoom])*200/220;
export const heightRatio=key=>Number((fixtures[key].height/worldHeroHeight).toFixed(2));
export const fixtureMask=state=>Object.keys(state??{}).filter(key=>state[key]).join('+')||'original';
export function createScaleSettings(room){
 return Object.fromEntries(Object.entries(scaleProfiles[room]?.steps??{}).filter(([,step])=>step.art).map(([key])=>[key,true]));
}
export function composeFurniture(base,layers,enabled,sheet){
 const active=Object.keys(enabled??{}).filter(key=>enabled[key]&&layers?.[key]);
 if(!active.length)return base;
 sheet.width=base.naturalWidth||base.width;sheet.height=base.naturalHeight||base.height;
 const g=sheet.getContext('2d');
 g.drawImage(base,0,0);
 for(const key of active)g.drawImage(layers[key],0,0,sheet.width,sheet.height);
 return sheet;
}
export function mountScaleCheck(panel,{walk,toggle}){
 const readout=panel.querySelector('[data-scale-steps]'),heading=panel.querySelector('h2');
 let currentRoom=null,buttons={};
 return (room,layers,settings)=>{
  const profile=scaleProfiles[room];
  panel.hidden=!profile;
  if(!profile)return;
  if(currentRoom!==room){
   currentRoom=room;buttons={};readout.replaceChildren();heading.textContent=profile.title;
   panel.setAttribute('aria-label',profile.title);
   for(const [key,d] of Object.entries(profile.steps)){
    const row=document.createElement('article'),head=document.createElement('h3'),copy=document.createElement('p');
    const go=document.createElement('button'),controls=document.createElement('div');
    head.textContent=d.label;copy.textContent=d.copy;
    go.type='button';go.textContent=d.label+'の前に立つ';
    go.addEventListener('click',()=>walk(key));controls.append(go);
    if(d.art){
     const mode=document.createElement('button');mode.type='button';
     mode.setAttribute('aria-label',d.label+'の調整後を表示');
     mode.addEventListener('click',()=>toggle(key));controls.append(mode);buttons[key]=mode;
    }
    row.append(head,copy,controls);readout.append(row);
   }
  }
  for(const [key,mode] of Object.entries(buttons)){
   mode.disabled=!layers?.[key];mode.setAttribute('aria-pressed',String(!!settings?.[key]&&!!layers?.[key]));
   mode.textContent=settings?.[key]&&layers?.[key]?'調整後':'元の背景';
  }
 };
}
