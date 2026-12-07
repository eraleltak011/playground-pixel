export const BATH_PASSAGE=Object.freeze({
 entry:'玄関・番台',changing:'脱衣所',bath:'大浴場',lounge:'休憩所',
 shop:'売店',outdoor:'露天風呂',sauna:'サウナ',courtyard:'涼み中庭'
});
export function passageThreshold(room){
 if(!Object.hasOwn(BATH_PASSAGE,room))return null;
 return room==='entry'?'noren':'entry';
}
export function passageDestinations(room){
 if(!passageThreshold(room))return [];
 const to=passageTo(room);
 return [[to,to==='hallway'?'縁側廊下':BATH_PASSAGE[to]]];
}
// Women's side, 2026-12 layout: 縁側 → 女湯ののれん → 脱衣所 → 大浴場 → 露天風呂 / サウナ.
// Each room's front threshold leads one step back along that line.
const BACK={changing:'hallway',bath:'changing',outdoor:'bath',sauna:'bath'};
export function passageTo(room){
 if(!passageThreshold(room)||room==='entry')return null;
 return BACK[room]??'hallway';
}
