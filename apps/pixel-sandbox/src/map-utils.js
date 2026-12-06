// マップの純粋ロジック（DOM/Canvasに依存しない）。Nodeでもテストできる。
export function validateMap(map) {
  if (!map || typeof map !== 'object') throw new Error('map is not an object');
  for (const k of ['id', 'cols', 'rows', 'tiles', 'legend', 'playerSpawn']) {
    if (map[k] === undefined) throw new Error(`map is missing ${k}`);
  }
  if (!Array.isArray(map.tiles) || map.tiles.length !== map.rows) {
    throw new Error(`map ${map.id}: tiles rows ${map.tiles?.length} != rows ${map.rows}`);
  }
  map.tiles.forEach((row, y) => {
    if (typeof row !== 'string' || row.length !== map.cols) {
      throw new Error(`map ${map.id}: row ${y} length ${row?.length} != cols ${map.cols}`);
    }
    for (const ch of row) {
      if (!map.legend[ch]) throw new Error(`map ${map.id}: unknown tile '${ch}' at row ${y}`);
    }
  });
  const s = map.playerSpawn;
  if (isSolid(map, s.x, s.y)) throw new Error(`map ${map.id}: player spawn is solid`);
  return true;
}

export function tileAt(map, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows) return '#';
  return map.tiles[ty][tx];
}

export function isSolid(map, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.cols || ty >= map.rows) return true;
  const ch = map.tiles[ty][tx];
  const entry = map.legend[ch];
  return entry ? !!entry.solid : true;
}

export function tileType(map, tx, ty) {
  const ch = tileAt(map, tx, ty);
  const entry = map.legend[ch];
  return entry ? entry.type : 'marble';
}

// 半径r（タイル単位）の円形アクターが (px, py) に立てるか。
export function canStand(map, px, py, r = 0.3) {
  return (
    !isSolid(map, Math.floor(px - r), Math.floor(py - r)) &&
    !isSolid(map, Math.floor(px + r), Math.floor(py - r)) &&
    !isSolid(map, Math.floor(px - r), Math.floor(py + r)) &&
    !isSolid(map, Math.floor(px + r), Math.floor(py + r))
  );
}

// 歩行可能なタイルをランダムに1つ返す（NPCの目的地用）。
export function randomWalkable(map, rand = Math.random) {
  for (let i = 0; i < 200; i++) {
    const x = Math.floor(rand() * map.cols);
    const y = Math.floor(rand() * map.rows);
    if (!isSolid(map, x, y)) return { x: x + 0.5, y: y + 0.5 };
  }
  return { x: map.playerSpawn.x + 0.5, y: map.playerSpawn.y + 0.5 };
}
