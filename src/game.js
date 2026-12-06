// ゲーム本体：設定 → アセット読み込み → 描画ループ → 操作・NPC。
// 設定が変わるたびにマップと画風を読み込み直すのがこのサンドボックスの中心。
import { TILE_SIZE, MAPS, STYLES, TIMES, CROWDS, DEFAULT_SETTINGS } from './config.js';
import { loadMap, loadStyle } from './asset-loader.js';
import { canStand, randomWalkable, validateMap } from './map-utils.js';
import { Renderer } from './renderer.js';
import { Input } from './input.js';

const NPC_PALETTES = {
  guestA: { cloth: '#8a3b4a', clothTrim: '#e8b830', hair: '#2a1a12', skin: '#f2c89b' },
  guestB: { cloth: '#3b6a4a', clothTrim: '#e8b830', hair: '#4a2a12', skin: '#e8b88a' },
  guestC: { cloth: '#5a4a8a', clothTrim: '#e8b830', hair: '#1a1a1a', skin: '#f2c89b' },
  staff: { cloth: '#2e4a7a', clothTrim: '#c9a227', hair: '#2a1a12', skin: '#f2c89b' },
};

export class Game {
  constructor(canvas, ui = {}) {
    this.canvas = canvas;
    this.ui = ui;
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    if (ui.dpad) this.input.bindDpad(ui.dpad);
    this.settings = { ...DEFAULT_SETTINGS };
    this.map = null;
    this.style = null;
    this.player = null;
    this.npcs = [];
    this.clock = 0;
    this.lastTs = 0;
    this._running = false;
  }

  async init() {
    this.populateSelect(this.ui.mapSelect, MAPS);
    this.populateSelect(this.ui.styleSelect, STYLES);
    this.populateSelect(this.ui.timeSelect, TIMES);
    this.populateSelect(this.ui.crowdSelect, CROWDS);
    for (const [key, el] of [['map', this.ui.mapSelect], ['style', this.ui.styleSelect], ['time', this.ui.timeSelect], ['crowd', this.ui.crowdSelect]]) {
      if (!el) continue;
      el.value = this.settings[key];
      el.addEventListener('change', () => {
        this.settings[key] = el.value;
        this.applySettings();
      });
    }
    await this.applySettings();
    this._running = true;
    const loop = (ts) => {
      if (!this._running) return;
      this.tick(ts);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  populateSelect(el, items) {
    if (!el) return;
    el.innerHTML = '';
    for (const item of items) {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = item.name;
      el.appendChild(opt);
    }
  }

  // 設定が変わるたびに、関連アセットを読み込んで反映する。
  async applySettings() {
    const [map, style] = await Promise.all([
      loadMap(this.settings.map),
      loadStyle(this.settings.style),
    ]);
    validateMap(map);
    this.map = map;
    this.style = style;
    this.renderer.resize(map);
    const spawn = map.playerSpawn;
    this.player = {
      x: spawn.x + 0.5,
      y: spawn.y + 0.5,
      moving: false,
      palette: style.player,
    };
    const crowd = CROWDS.find((c) => c.id === this.settings.crowd) || CROWDS[1];
    const spawns = map.npcSpawns || [];
    this.npcs = [];
    for (let i = 0; i < crowd.count; i++) {
      const base = spawns[i % Math.max(1, spawns.length)] || { x: spawn.x, y: spawn.y, color: 'guestA' };
      this.npcs.push({
        x: base.x + 0.5,
        y: base.y + 0.5,
        target: null,
        pause: Math.random() * 2,
        speed: 1.0 + Math.random() * 0.6,
        moving: false,
        palette: NPC_PALETTES[base.color] || NPC_PALETTES.guestA,
      });
    }
    this.updateStatus();
  }

  updateStatus() {
    if (!this.ui.status) return;
    const mapName = (MAPS.find((m) => m.id === this.settings.map) || {}).name || this.settings.map;
    const styleName = (STYLES.find((s) => s.id === this.settings.style) || {}).name || this.settings.style;
    this.ui.status.textContent = `マップ：${mapName} ／ 画風：${styleName} ／ NPC：${this.npcs.length}人`;
  }

  tick(ts) {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0);
    this.lastTs = ts;
    this.clock += dt;
    if (!this.map || !this.style) return;
    this.updatePlayer(dt);
    this.updateNpcs(dt);
    this.renderer.draw({
      map: this.map,
      style: this.style,
      player: this.player,
      npcs: this.npcs,
      time: this.settings.time,
      clock: this.clock,
    });
  }

  updatePlayer(dt) {
    const dir = this.input.dir();
    const p = this.player;
    p.moving = dir.x !== 0 || dir.y !== 0;
    if (!p.moving) return;
    const speed = 4.2; // タイル/秒
    const nx = p.x + dir.x * speed * dt;
    if (canStand(this.map, nx, p.y)) p.x = nx;
    const ny = p.y + dir.y * speed * dt;
    if (canStand(this.map, p.x, ny)) p.y = ny;
  }

  updateNpcs(dt) {
    for (const npc of this.npcs) {
      if (npc.pause > 0) {
        npc.pause -= dt;
        npc.moving = false;
        if (npc.pause > 0) continue;
        npc.target = randomWalkable(this.map);
      }
      if (!npc.target) {
        npc.target = randomWalkable(this.map);
        continue;
      }
      const dx = npc.target.x - npc.x;
      const dy = npc.target.y - npc.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.08) {
        npc.target = null;
        npc.pause = 1 + Math.random() * 3; // 立ち止まって景色を眺める
        npc.moving = false;
        continue;
      }
      const step = (npc.speed * dt) / dist;
      const nx = npc.x + dx * step;
      const ny = npc.y + dy * step;
      npc.moving = true;
      if (canStand(this.map, nx, npc.y)) npc.x = nx;
      if (canStand(this.map, npc.x, ny)) npc.y = ny;
    }
  }
}
