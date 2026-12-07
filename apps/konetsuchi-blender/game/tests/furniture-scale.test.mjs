import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {cast,withCast} from '../src/cast.js';
import {route} from '../src/space.js';
import {composeFurniture,fixtureMask,fixtures,heightRatio} from '../src/furniture-scale.js';
const room=JSON.parse(readFileSync(new URL('../public/maps/mall-style.json',import.meta.url)));
test('both new check spots and both stair links are reachable without crossing the stylist',()=>{
 const map=withCast(room,cast['mall-style']);
 for(const id of ['scale-shelf','scale-door','stairs-down','stairs-up','mirror']){
  const spot=map.spots.find(s=>s.id===id);assert.ok(route(map,map.spawn,spot.at)?.length>0,id);
 }
 assert.equal(map.spots.find(s=>s.id==='stairs-up').room,'mall-books');
 assert.equal(map.spots.find(s=>s.id==='stairs-down').room,'mall-food');
 for(const f of Object.values(fixtures))assert.ok(existsSync(new URL('../public/'+f.art.slice(2),import.meta.url)));
 assert.ok(heightRatio('shelf')<heightRatio('door'));
 assert.ok(heightRatio('door')>=1.3&&heightRatio('door')<=1.5);
});
test('layers can be selected independently, always preserving native plate dimensions',()=>{
 const base={width:1440,height:811},plates={shelf:{id:'s'},door:{id:'d'}},called=[];
 const sheet={getContext:()=>({drawImage:(art,...args)=>called.push([art,args])})};
 assert.equal(fixtureMask({door:true,shelf:false}),'door');
 assert.equal(composeFurniture(base,plates,{door:false,shelf:false},sheet),base);
 assert.equal(composeFurniture(base,plates,{door:true,shelf:false},sheet),sheet);
 assert.deepEqual(called,[[base,[0,0]],[plates.door,[0,0,1440,811]]]);
});

// Painted-plate review: this room is now built in Blender (see blender/), so these overlay checks no longer apply.
test.skip('bath review adds only restoration overlays and reachable check locations',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/map.json',import.meta.url))),cast.bath);
 assert.deepEqual(createScaleSettings('bath'),{stool:true,mirror:true});
 assert.deepEqual(createScaleSettings('lab-oblique'),{});
 for(const action of Object.values(scaleProfiles.bath.steps)){
  const spot=map.spots.find(x=>x.id===action.id);assert.ok(route(map,map.spawn,spot.at)?.length);
  if(action.art)assert.ok(existsSync(new URL('../public/'+action.art.slice(2),import.meta.url)));
 }
 assert.equal(map.water.length,2);
});

// Painted-plate review: this room is now built in Blender (see blender/), so these overlay checks no longer apply.
test.skip('entry review keeps the original keeper and both physical portal tiles',async()=>{
 const {scaleProfiles,createScaleSettings,entryBellAnchor}=await import('../src/furniture-scale.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/entry.json',import.meta.url))),cast.entry);
 assert.deepEqual(cast.entry.at,[8,2]);
 assert.deepEqual(createScaleSettings('entry'),{counter:true,doorway:true,cubbies:true});
 for(const step of Object.values(scaleProfiles.entry.steps)){
  assert.ok(route(map,map.spawn,map.spots.find(s=>s.id===step.id).at)?.length);
  assert.ok(existsSync(new URL('../public/'+step.art.slice(2),import.meta.url)));
 }
 assert.equal(map.spots.find(s=>s.id==='entry').room,'town');
 assert.equal(map.spots.find(s=>s.id==='noren').room,'hallway');
 assert.equal(entryBellAnchor().at(1),310);
 assert.ok(entryBellAnchor({adjusted:true}).at(1)>entryBellAnchor().at(1));
});

// Painted-plate review: this room is now built in Blender (see blender/), so these overlay checks no longer apply.
test.skip('hall has independent low portals and shelf, while all eight doorway tiles stay functional',async()=>{
 const {createScaleSettings,scaleProfiles,hallwayCurtainHit,hallwayPostcardAnchor}=await import('../src/furniture-scale.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/hallway.json',import.meta.url))),cast.hallway);
 assert.deepEqual(createScaleSettings('hallway'),{thresholds:true,postcards:true});
 for(const step of Object.values(scaleProfiles.hallway.steps)) {
  assert.ok(route(map,map.spawn,map.spots.find(s=>s.id===step.id).at)?.length);
  assert.ok(existsSync(new URL('../public/'+step.art.slice(2),import.meta.url)));
 }
 const links=map.spots.filter(s=>s.room);
 assert.equal(links.length,8);
 for(const s of links)assert.ok(route(map,map.spawn,s.at)!==null);
 for(const id of ['outdoor-door','changing-door','bath-door','lounge-door']){
  const s=links.find(s=>s.id===id);
  assert.deepEqual(hallwayCurtainHit(s,false),s.hit);
  assert.ok(hallwayCurtainHit(s,true)[1]>s.hit[1]);
 }
 assert.deepEqual(hallwayCurtainHit(links.find(s=>s.id==='courtyard-door'),true),links.find(s=>s.id==='courtyard-door').hit);
 assert.ok(hallwayPostcardAnchor(true)[1]>map.spots.find(s=>s.id==='postcards').fixture[1]);
});

// Painted-plate review: this room is now built in Blender (see blender/), so these overlay checks no longer apply.
test.skip('changing room low furniture preserves the bench obstacle, door approach, and basket tag action',async()=>{
 const {scaleProfiles,createScaleSettings,changingTagAnchor}=await import('../src/furniture-scale.js');
 const {nearProp}=await import('../src/props.js');
 const map=JSON.parse(readFileSync(new URL('../public/maps/changing.json',import.meta.url)));
 assert.deepEqual(createScaleSettings('changing'),{basketRack:true,sittingBench:true});
 for(const step of Object.values(scaleProfiles.changing.steps)){
  assert.ok(route(map,map.spawn,map.spots.find(s=>s.id===step.id).at)!==null);
  if(step.art)assert.ok(existsSync(new URL('../public/'+step.art.slice(2),import.meta.url)));
 }
 assert.ok(map.footprints.some(p=>p.id==='cypress-bench-legs'));
 const {walkable,canTraverse}=await import('../src/space.js');
 assert.equal(walkable(map,2,3),true,'open floor north of the bench');
 assert.equal(walkable(map,2,8),false,'keep feet off the base of the bench');
 assert.equal(canTraverse(map,[3,8],[2,8]),false,'side tap/step cannot cross the bench');
 assert.equal(walkable(map,1,5),false,'rack remains solid');
 assert.ok(map.footprints.some(p=>p.id==='front-vanity-stool'));
 assert.equal(nearProp('changing',[3,5],map).id,'basket-tag');
 assert.deepEqual(changingTagAnchor(false),[318,373]);
 assert.ok(changingTagAnchor(true)[1]>373);
});

test('lounge check spots leave the tatami routes open and retain tea and old doorway behavior',async()=>{
 const {scaleProfiles,createScaleSettings,loungeTeaAnchor}=await import('../src/furniture-scale.js');
 const {nearProp}=await import('../src/props.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/lounge.json',import.meta.url))),cast.lounge);
 assert.deepEqual(createScaleSettings('lounge'),{teaStand:true,cushionBench:true});
 for(const step of Object.values(scaleProfiles.lounge.steps)){
  assert.ok(route(map,map.spawn,map.spots.find(s=>s.id===step.id).at)?.length);
  if(step.art)assert.ok(existsSync(new URL('../public/'+step.art.slice(2),import.meta.url)));
 }
 assert.equal(nearProp('lounge',[2,2],map).id,'warm-tea');
 assert.deepEqual(loungeTeaAnchor(false),[466,279]);
 assert.ok(loungeTeaAnchor(true)[1]>279);
});

// Painted-plate review: this room is now built in Blender (see blender/), so these overlay checks no longer apply.
test.skip('outdoor scale review only composites the bench area and keeps all four viewpoints, water and hallway return',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {passageThreshold,passageDestinations}=await import('../src/bath-passage.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const map=JSON.parse(readFileSync(new URL('../public/maps/outdoor.json',import.meta.url)));
 assert.deepEqual(createScaleSettings('outdoor'),{gardenBench:true});
 const ids=Object.values(scaleProfiles.outdoor.steps).map(s=>s.id);
 assert.deepEqual(ids,['entry','stone-bath','gate','bench']);
 for (const id of ids) assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null);
 const file=readFileSync(new URL('../public/art/outdoor-scale-bench.webp',import.meta.url));
 assert.equal(file.toString('ascii',8,16),'WEBPVP8L');
 assert.deepEqual(map.water[0].near,map.spots.find(x=>x.id==='stone-bath').at);
 assert.deepEqual(map.blocked.find(x=>x.id==='bench-and-bucket').rect,[10,2,1,5]);
 assert.equal(passageThreshold('outdoor'),'entry');
 assert.deepEqual(passageDestinations('outdoor'),[['bath','大浴場']]);
 assert.equal(ROOM_ZOOM.outdoor,1.78);
});

// Painted-plate review: this room is now built in Blender (see blender/), so these overlay checks no longer apply.
test.skip('sauna keeps both benches independently comparable, preserving heater, camera, and hallway return',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {passageThreshold,passageDestinations}=await import('../src/bath-passage.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const map=JSON.parse(readFileSync(new URL('../public/maps/sauna.json',import.meta.url)));
 assert.deepEqual(createScaleSettings('sauna'),{sideTier:true,rearTier:true});
 assert.equal(ROOM_ZOOM.sauna,1.60);
 assert.equal(passageThreshold('sauna'),'entry');
 assert.deepEqual(passageDestinations('sauna'),[['bath','大浴場']]); // the sauna opens off the big bath
 for(const {id,art} of Object.values(scaleProfiles.sauna.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art) assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 assert.equal(scaleProfiles.sauna.steps.heater.art,undefined);
 assert.deepEqual(map.blocked.find(x=>x.id==='heater-and-guard').rect,[0,5,3,6]);
});

test('shop counter overlay is optional and keeps the keeper, cooler light and hallway return intact',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {passageThreshold,passageDestinations}=await import('../src/bath-passage.js');
 const {nearProp}=await import('../src/props.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/shop.json',import.meta.url))),cast.shop);
 assert.deepEqual(createScaleSettings('shop'),{counter:true});
 assert.deepEqual(cast.shop.at,[9,4]);
 assert.equal(ROOM_ZOOM.shop,1.72);
 assert.equal(nearProp('shop',[12,3],map).id,'fridge');
 assert.equal(passageThreshold('shop'),'entry');
 assert.deepEqual(passageDestinations('shop'),[['hallway','縁側廊下']]);
 for(const {id,art} of Object.values(scaleProfiles.shop.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
});

test('courtyard bench is independently comparable and its porch chime and physical exit are preserved',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {passageThreshold,passageDestinations}=await import('../src/bath-passage.js');
 const {nearProp}=await import('../src/props.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const map=JSON.parse(readFileSync(new URL('../public/maps/courtyard.json',import.meta.url)));
 assert.deepEqual(createScaleSettings('courtyard'),{verandaBench:true});
 assert.equal(ROOM_ZOOM.courtyard,1.8);
 assert.equal(nearProp('courtyard',[13,3],map).id,'chime');
 assert.equal(passageThreshold('courtyard'),'entry');
 assert.deepEqual(passageDestinations('courtyard'),[['hallway','縁側廊下']]);
 for(const {id,art} of Object.values(scaleProfiles.courtyard.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 assert.equal(map.spots.find(x=>x.id==='scale-garden-gate').room,undefined);
});

test('roadside vending comparison moves the glow with the pickup slot, not the public routes',async()=>{
 const {scaleProfiles,createScaleSettings,townVendAnchor}=await import('../src/furniture-scale.js');
 const {roadsideAt,createRoadside,roadmapAction}=await import('../src/roadside.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const map=JSON.parse(readFileSync(new URL('../public/maps/town.json',import.meta.url)));
 assert.deepEqual(createScaleSettings('town'),{vendor:true});
 assert.equal(ROOM_ZOOM.town,1.68);
 for(const {id,art} of Object.values(scaleProfiles.town.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 const vendor=map.spots.find(x=>x.id==='vending');
 assert.deepEqual(townVendAnchor(false,vendor.fixture),[165,418]);
 assert.deepEqual(townVendAnchor(true,vendor.fixture),[165,425]);
 assert.equal(townVendAnchor(true,null),null);
 const state=createRoadside();
 roadmapAction(state,roadsideAt(map,map.spots.find(x=>x.id===scaleProfiles.town.steps.vendor.id).at),0);
 assert.equal(state.cider,true);
 assert.equal(map.spots.find(x=>x.id==='bath-door').room,'entry');
 assert.equal(map.spots.find(x=>x.id==='market-door').room,'market');
});

test('alley trigger geometry is preserved while door hardware overlays are independent',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const map=JSON.parse(readFileSync(new URL('../public/maps/lanes.json',import.meta.url)));
 assert.deepEqual(createScaleSettings('lanes'),{officeDoor:true,reuseDoor:true});
 assert.equal(ROOM_ZOOM.lanes,1.76);
 for(const {id,art} of Object.values(scaleProfiles.lanes.steps)){
   const s=map.spots.find(x=>x.id===id);
   assert.ok(route(map,map.spawn,s.at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 assert.deepEqual(map.spots.find(x=>x.id==='office-door').hit,[.711,.381,.793,.638]);
 assert.deepEqual(map.spots.find(x=>x.id==='reuse-door').hit,[.45,.373,.565,.638]);
 assert.deepEqual(map.spots.filter(x=>x.room).map(x=>x.room),['pachinko','reuse','office','town','river','home']);
});

test('market checkout and rest of the basket loop remain available after the counter overlay',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {createMarketState,marketAction,applyMarketAction,marketBasket}=await import('../src/market.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/market.json',import.meta.url))),cast.market);
 const basket=createMarketState();
 assert.deepEqual(createScaleSettings('market'),{checkout:true});
 assert.equal(ROOM_ZOOM.market,1.74);
 for(const {id,art} of Object.values(scaleProfiles.market.steps)){
   const s=map.spots.find(x=>x.id===id);assert.ok(route(map,map.spawn,s.at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
   if(['produce','bread','milk'].includes(id)) assert.ok(applyMarketAction(basket,marketAction(map,s.at,basket)).changed,id);
 }
 assert.ok(applyMarketAction(basket,marketAction(map,[13,5],basket)).changed);
 assert.equal(marketBasket(basket).count,3);
 assert.ok(marketBasket(basket).wrapped);
 assert.equal(map.spots.find(x=>x.id==='town-door').room,'town');
});

test('gallery stool A/B remains separate from the display light and alley exit',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/pachinko.json',import.meta.url))),cast.pachinko);
 assert.deepEqual(createScaleSettings('pachinko'),{rearStools:true});
 assert.equal(ROOM_ZOOM.pachinko,1.8);
 for(const {id,art} of Object.values(scaleProfiles.pachinko.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 assert.deepEqual(map.spots.find(x=>x.id==='demo').fixture,[897,222]);
 assert.equal(map.spots.find(x=>x.id==='lanes-door').room,'lanes');
});

test('reuse radio lights the appropriate height in A/B and still plays its original broadcasts',async()=>{
 const {scaleProfiles,createScaleSettings,reuseRadioAnchor}=await import('../src/furniture-scale.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const {createFacilityState,useFacility,facilityAt}=await import('../src/facilities.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/reuse.json',import.meta.url))),cast.reuse);
 assert.deepEqual(createScaleSettings('reuse'),{radio:true});
 assert.equal(ROOM_ZOOM.reuse,1.82);
 for(const {id,art} of Object.values(scaleProfiles.reuse.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 assert.equal(reuseRadioAnchor(false),null);
 assert.deepEqual(reuseRadioAnchor(true),[525,378]);
 assert.match(useFacility(createFacilityState(),facilityAt(map,[4,2]),0),/川沿い/);
 assert.equal(map.spots.find(x=>x.id==='lanes-door').room,'lanes');
});

test('office desk and frosted door compare independently; the phone anchor and tap target follow the desk',async()=>{
 const {scaleProfiles,createScaleSettings,officePhoneAnchor,officePhoneHit}=await import('../src/furniture-scale.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const {createFacilityState,useFacility,facilityAt}=await import('../src/facilities.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/office.json',import.meta.url))),cast.office);
 assert.deepEqual(createScaleSettings('office'),{phoneDesk:true,frosted:true});
 assert.equal(ROOM_ZOOM.office,1.87);
 for(const {id,art} of Object.values(scaleProfiles.office.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 const phone=map.spots.find(x=>x.id==='phone');
 assert.deepEqual(officePhoneHit(phone,false),phone.hit);
 assert.ok(officePhoneHit(phone,true)[1]>phone.hit[1]);
 assert.deepEqual(officePhoneAnchor(true),[1046,350]);
 assert.match(useFacility(createFacilityState(),facilityAt(map,[13,3]),0),/忘れもの課/);
 assert.equal(map.spots.find(x=>x.id==='back-door').room,undefined);
 assert.equal(map.spots.find(x=>x.id==='lanes-door').room,'lanes');
});

test('river preserves bench, river event and road return while the notice board is independently comparable',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/river.json',import.meta.url))),cast.river);
 assert.deepEqual(createScaleSettings('river'),{notice:true});
 assert.equal(ROOM_ZOOM.river,1.68);
 for(const {id,art} of Object.values(scaleProfiles.river.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 assert.deepEqual(map.spots.find(x=>x.id==='river-edge').fixture,[745,330]);
 assert.equal(map.spots.find(x=>x.id==='river-entry').room,'lanes');
});

test('station bench and gates compare separately without affecting the timetable, mall or bus links',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const {facilityAt}=await import('../src/facilities.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/station.json',import.meta.url))),cast.station);
 assert.deepEqual(createScaleSettings('station'),{waitingBench:true,gates:true});
 assert.equal(ROOM_ZOOM.station,1.78);
 for(const {id,art} of Object.values(scaleProfiles.station.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 assert.equal(facilityAt(map,[9,2]).place.id,'departures');
 assert.equal(map.spots.find(x=>x.id==='mall-door').room,'mall-food');
 assert.equal(map.spots.find(x=>x.id==='bus-door').room,'town');
 assert.equal(map.spots.find(x=>x.id==='ticket-gates').room,undefined);
});

test('food floor island can compare without changing the sample case and mall or station routes',async()=>{
 const {scaleProfiles,createScaleSettings}=await import('../src/furniture-scale.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const {facilityAt,useFacility,createFacilityState}=await import('../src/facilities.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/mall-food.json',import.meta.url))),cast['mall-food']);
 assert.deepEqual(createScaleSettings('mall-food'),{gift:true});
 assert.equal(ROOM_ZOOM['mall-food'],1.76);
 for(const {id,art} of Object.values(scaleProfiles['mall-food'].steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 assert.match(useFacility(createFacilityState(),facilityAt(map,[3,5]),0),/焼き菓子/);
 assert.equal(map.spots.find(x=>x.id==='stairs-up').room,'mall-style');
 assert.equal(map.spots.find(x=>x.id==='station-door').room,'station');
});

test('book table A/B retains book read-out, cafe access and the 2F escalator',async()=>{
 const {scaleProfiles,createScaleSettings,mallBookAnchor}=await import('../src/furniture-scale.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const {facilityAt,useFacility,createFacilityState}=await import('../src/facilities.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/mall-books.json',import.meta.url))),cast['mall-books']);
 assert.deepEqual(createScaleSettings('mall-books'),{bookTable:true});
 assert.equal(ROOM_ZOOM['mall-books'],1.82);
 for(const {id,art} of Object.values(scaleProfiles['mall-books'].steps)){
  assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
  if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 assert.deepEqual(mallBookAnchor(true),[447,423]);
 assert.equal(mallBookAnchor(false),null);
 assert.match(useFacility(createFacilityState(),facilityAt(map,[6,4]),0),/町の音/);
 assert.equal(map.spots.find(x=>x.id==='stairs-down').room,'mall-style');
});

test('bus stop artwork and hit area move together, while seat walkthrough and alighting remain original',async()=>{
 const {scaleProfiles,createScaleSettings,busStopAnchor,busStopHit}=await import('../src/furniture-scale.js');
 const {ROOM_ZOOM}=await import('../src/walk-camera.js');
 const {facilityAt}=await import('../src/facilities.js');
 const map=withCast(JSON.parse(readFileSync(new URL('../public/maps/bus.json',import.meta.url))),cast.bus);
 assert.deepEqual(createScaleSettings('bus'),{stopControl:true});
 assert.equal(ROOM_ZOOM.bus,1.58);
 for(const {id,art} of Object.values(scaleProfiles.bus.steps)){
   assert.ok(route(map,map.spawn,map.spots.find(x=>x.id===id).at)!==null,id);
   if(art)assert.ok(existsSync(new URL('../public/'+art.slice(2),import.meta.url)));
 }
 const spot=map.spots.find(x=>x.id==='stop-button');
 assert.deepEqual(busStopHit(spot,false),spot.hit);
 const [l,t,r,b]=busStopHit(spot,true),[x,y]=busStopAnchor(true);
 assert.ok(x/1440>l&&x/1440<r&&y/811>t&&y/811<b);
 assert.equal(facilityAt(map,[16,4]).place.id,'stop-button');
 assert.deepEqual(map.spots.find(x=>x.id==='alight').at,[21,4]);
 assert.equal(map.panes.length,3);
});
