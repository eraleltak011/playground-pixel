// Item catalog: every item that can sit in the inventory is declared here.
// id     stable save key (never rename; add a new id instead)
// kind   'food' | 'souvenir' | 'key' (key items: story items, cannot be sold or dropped)
// price  shop price in yen (仮の値段。調整してよい), null when it is not sold
// max    how many fit in the inventory
// The first three ids match the supermarket goods in src/market.js on purpose.
export const ITEMS=Object.freeze(Object.fromEntries([
 {id:'produce',name:'旬の野菜',kind:'food',price:180,max:9,note:'青果棚の、つやつやした季節の野菜。'},
 {id:'bread',name:'丸パン',kind:'food',price:120,max:9,note:'窓辺の棚の焼きたて。まだ少しあたたかい。'},
 {id:'milk',name:'びんの牛乳',kind:'food',price:150,max:9,note:'湯上がりにうれしい、冷えた瓶の牛乳。'},
 {id:'ramune',name:'ラムネ',kind:'food',price:130,max:9,note:'県道の自販機の横で売っている、びー玉入りの瓶。'},
 {id:'blue-mitten',name:'青い片手袋',kind:'key',price:null,max:1,note:'番台で預かった忘れもの。親指だけ黄色い。'}
].map(item=>[item.id,Object.freeze(item)])));
export function itemById(id){return Object.hasOwn(ITEMS,id)?ITEMS[id]:null;}
