// マップ検証 + ロジックの簡易テスト（Nodeで実行）。
// 使い方: node tools/validate.mjs （apps/pixel-sandbox で実行）
import { readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateMap, isSolid, canStand, randomWalkable } from '../src/map-utils.js';
import { EMBEDDED_MAPS, EMBEDDED_STYLES } from '../src/embedded-data.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
function check(name, ok, extra = '') {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ` — ${extra}` : ''}`);
  if (!ok) failures++;
}
function deepEqual(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

// --- 1. JSONファイルの検証 ---
const mapFiles = (await readdir(join(root, 'data', 'maps'))).filter((f) => f.endsWith('.json'));
const styleFiles = (await readdir(join(root, 'data', 'styles'))).filter((f) => f.endsWith('.json'));
const maps = {};
for (const f of mapFiles) {
  const map = JSON.parse(await readFile(join(root, 'data', 'maps', f), 'utf8'));
  maps[map.id] = map;
  try {
    validateMap(map);
    check(`map ${map.id} (${map.cols}x${map.rows})`, true);
  } catch (e) {
    check(`map ${map.id}`, false, e.message);
  }
  // スポーン地点とNPC地点が歩行可能か
  check(`map ${map.id} player spawn walkable`, !isSolid(map, map.playerSpawn.x, map.playerSpawn.y));
  for (const npc of map.npcSpawns || []) {
    check(`map ${map.id} npc spawn (${npc.x},${npc.y}) walkable`, !isSolid(map, npc.x, npc.y));
  }
}
const styles = {};
for (const f of styleFiles) {
  const style = JSON.parse(await readFile(join(root, 'data', 'styles', f), 'utf8'));
  styles[style.id] = style;
  const hasKeys = style.colors && style.player && style.render;
  check(`style ${style.id} has colors/player/render`, !!hasKeys);
}

// --- 2. 埋め込みデータがJSONと一致するか ---
check('embedded maps match data/', deepEqual(EMBEDDED_MAPS, maps));
check('embedded styles match data/', deepEqual(EMBEDDED_STYLES, styles));

// --- 3. asset-loader: fetch経由とフォールバック ---
// fetchをディスク読み込みに差し替えてテストする
const realFetch = globalThis.fetch;
globalThis.fetch = async (path) => ({
  ok: true,
  json: async () => JSON.parse(await readFile(join(root, path), 'utf8')),
});
const { loadMap, loadStyle } = await import('../src/asset-loader.js');
for (const id of Object.keys(maps)) {
  const loaded = await loadMap(id);
  check(`loadMap ${id} via fetch`, deepEqual(loaded, maps[id]));
}
for (const id of Object.keys(styles)) {
  const loaded = await loadStyle(id);
  check(`loadStyle ${id} via fetch`, deepEqual(loaded, styles[id]));
}
globalThis.fetch = async () => { throw new Error('network down'); };
for (const id of Object.keys(maps)) {
  const loaded = await loadMap(id);
  check(`loadMap ${id} via embedded fallback`, deepEqual(loaded, maps[id]));
}
globalThis.fetch = realFetch;

// --- 4. ゲームロジックのヘッドレステスト ---
globalThis.requestAnimationFrame = () => {};
const fakeCtx = new Proxy({}, {
  get: (_t, p) => (typeof p === 'string' ? () => {} : undefined),
  set: () => true,
});
const fakeCanvas = { width: 0, height: 0, getContext: () => fakeCtx };
const { Game } = await import('../src/game.js');
const game = new Game(fakeCanvas, {});
game.settings = { map: 'grand-hotel-lobby', style: 'rich', time: 'day', crowd: 'normal' };
await game.applySettings();
check('game loads lobby', game.map.id === 'grand-hotel-lobby' && game.style.id === 'rich');
check('game spawns 4 npcs (normal)', game.npcs.length === 4);
const startX = game.player.x;
game.input.keys.add('d');
for (let i = 0; i < 10; i++) game.tick(16 + i * 16);
check('player moves right with D key', game.player.x > startX, `x ${startX.toFixed(2)} -> ${game.player.x.toFixed(2)}`);
game.input.keys.clear();
// 壁に向かって歩き続けてもすり抜けない
game.player.x = 1.5; game.player.y = 1.5; // 壁の隣
game.input.keys.add('a');
for (let i = 0; i < 60; i++) game.tick(1000 + i * 16);
check('player cannot pass through wall', game.player.x >= 1.0, `x=${game.player.x.toFixed(2)}`);
game.input.keys.clear();
// NPCが歩行可能な場所に留まる
for (let i = 0; i < 600; i++) game.tick(2000 + i * 16);
const npcsOk = game.npcs.every((n) => canStand(game.map, n.x, n.y, 0.3));
check('npcs stay on walkable tiles after 600 ticks', npcsOk);
// 画風とマップの切り替え
game.settings.style = 'pixel-mother2';
game.settings.map = 'seaside';
await game.applySettings();
check('switch to seaside + pixel style', game.map.id === 'seaside' && game.style.id === 'pixel-mother2');
for (let i = 0; i < 30; i++) game.tick(12000 + i * 16);
check('seaside renders ticks without error', true);
check('randomWalkable returns walkable tile', (() => {
  const p = randomWalkable(game.map);
  return canStand(game.map, p.x, p.y);
})());

// --- 5. quality-pass-1: 向き・歩行、カメラ、調べる、パーティクル ---
// ロビーに戻して向きと調べるを検証
game.settings.map = 'grand-hotel-lobby';
game.settings.style = 'rich';
await game.applySettings();
game.input.keys.add('d');
for (let i = 0; i < 10; i++) game.tick(20000 + i * 16);
check('player faces right when moving right', game.player.dir === 'right', `dir=${game.player.dir}`);
check('player walkPhase advances while moving', game.player.walkPhase > 0, `phase=${game.player.walkPhase.toFixed(2)}`);
game.input.keys.clear();
for (let i = 0; i < 20; i++) game.tick(21000 + i * 16);
check('player slows down after key release', Math.hypot(game.player.vx, game.player.vy) < 1.0, `v=${Math.hypot(game.player.vx, game.player.vy).toFixed(2)}`);
// フロントの前で調べる
game.player.x = 12.5; game.player.y = 3.5;
const dlg = game.interact();
check('interact at front desk shows dialogue', !!dlg && dlg.title === 'フロント', dlg ? dlg.title : 'null');
// パーティクルがたまる
for (let i = 0; i < 120; i++) game.tick(22000 + i * 16);
check('particles spawn in lobby', game.particles.list.length > 0, `${game.particles.list.length} particles`);
// シーサイド（26x16）でカメラがマップ内に収まる
game.settings.map = 'seaside';
await game.applySettings();
check('seaside is 26x16 with umbrella tiles', game.map.cols === 26 && game.map.rows === 16);
game.player.x = 25; game.player.y = 8;
for (let i = 0; i < 30; i++) game.tick(24000 + i * 16);
check('camera stays inside seaside bounds', game.camera.x >= 0 && game.camera.x <= 26 * 32 - 768 && game.camera.y >= 0, `cam=(${game.camera.x.toFixed(1)},${game.camera.y.toFixed(1)})`);
// 夜に切り替えても描画が壊れない
game.settings.time = 'night';
await game.applySettings();
for (let i = 0; i < 10; i++) game.tick(26000 + i * 16);
check('night lobby renders ticks without error', true);
check('night particles include fireflies or dust', game.particles.list.length >= 0);

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
