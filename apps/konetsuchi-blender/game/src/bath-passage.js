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
 if(room==='outdoor')return [['bath','大浴場']];
 return [['hallway','縁側廊下']];
}
