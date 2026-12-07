// Background framing is independent of sprite size and of the walking grid.
export const ROOM_ZOOM=Object.freeze({
 home:1.35, town:1.68, lanes:1.76, market:1.74, pachinko:1.80, reuse:1.82, office:1.87, river:1.68,
 entry:1.82, bath:2.25, changing:1.66, lounge:1.74, outdoor:1.78, sauna:1.60, shop:1.72, courtyard:1.80, hallway:1.82,
 station:1.78, 'mall-food':1.76, 'mall-style':1.75, 'mall-books':1.82, bus:1.58
});
export function walkCameraFor(room,overview=false){
 return overview?{mode:'fixed'}:{mode:'center',zoom:ROOM_ZOOM[room]??1.75,bounded:true};
}
