// サンドボックス全体の設定カタログ。
// 新しいマップ・画風を追加するときは、ここに1行足して data/ にJSONを置くだけ。
export const TILE_SIZE = 32;

export const MAPS = [
  { id: 'grand-hotel-lobby', name: 'グランドホテル・ロビー', file: 'data/maps/grand-hotel-lobby.json' },
  { id: 'seaside', name: 'シーサイド', file: 'data/maps/seaside.json' },
  { id: 'plaza', name: '広場', file: 'data/maps/plaza.json' },
];

export const STYLES = [
  { id: 'rich', name: 'リッチ', file: 'data/styles/rich.json' },
  { id: 'pixel-mother2', name: 'ピクセル（Mother2風）', file: 'data/styles/pixel-mother2.json' },
];

export const TIMES = [
  { id: 'day', name: '昼' },
  { id: 'evening', name: '夕方' },
  { id: 'night', name: '夜' },
];

export const CROWDS = [
  { id: 'quiet', name: '静か', count: 2 },
  { id: 'normal', name: 'ふつう', count: 4 },
  { id: 'busy', name: 'にぎやか', count: 7 },
];

export const DEFAULT_SETTINGS = {
  map: 'grand-hotel-lobby',
  style: 'rich',
  time: 'day',
  crowd: 'normal',
};
