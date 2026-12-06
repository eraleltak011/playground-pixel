// 設定駆動のアセットローダー。
// 1. data/maps/*.json / data/styles/*.json を fetch で読む
// 2. 失敗したら（file:// で開いた場合など）埋め込みデータにフォールバックする
// 新しいマップ・画風はJSONを置くだけで読み込まれる。JSの変更は不要。
import { EMBEDDED_MAPS, EMBEDDED_STYLES } from './embedded-data.js';
import { validateMap } from './map-utils.js';

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`fetch ${path}: ${res.status}`);
  return res.json();
}

function clone(x) {
  return JSON.parse(JSON.stringify(x));
}

export async function loadMap(id) {
  try {
    const map = await fetchJson(`data/maps/${id}.json`);
    validateMap(map);
    return map;
  } catch (err) {
    const embedded = EMBEDDED_MAPS[id];
    if (!embedded) throw new Error(`map not found: ${id} (${err.message})`);
    validateMap(embedded);
    return clone(embedded);
  }
}

export async function loadStyle(id) {
  try {
    return await fetchJson(`data/styles/${id}.json`);
  } catch (err) {
    const embedded = EMBEDDED_STYLES[id];
    if (!embedded) throw new Error(`style not found: ${id} (${err.message})`);
    return clone(embedded);
  }
}
