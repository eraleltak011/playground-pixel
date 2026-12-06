// ゲーム本体：設定 → アセット読み込み → 描画ループ → 操作・NPC。
// 設定が変わるたびにマップと画風を読み込み直すのがこのサンドボックスの中心。
// quality-pass-1: 向き・歩行アニメ、速度の滑らかさ、カメラ追従、NPCのふきだし、
// 調べる・話すインタラクション（Eキー／ボタン）、パーティクルを追加。
import { TILE_SIZE, MAPS, STYLES, TIMES, CROWDS, DEFAULT_SETTINGS } from './config.js';
import { loadMap, loadStyle } from './asset-loader.js';
import { canStand, randomWalkable, validateMap } from './map-utils.js';
import { Renderer, VIEW_W, VIEW_H } from './renderer.js';
import { Input } from './input.js';
import { Particles } from './particles.js';

const NPC_PALETTES = {
  guestA: { cloth: '#8a3b4a', clothTrim: '#e8b830', hair: '#2a1a12', skin: '#f2c89b' },
  guestB: { cloth: '#3b6a4a', clothTrim: '#e8b830', hair: '#4a2a12', skin: '#e8b88a' },
  guestC: { cloth: '#5a4a8a', clothTrim: '#e8b830', hair: '#1a1a1a', skin: '#f2c89b' },
  staff: { cloth: '#2e4a7a', clothTrim: '#c9a227', hair: '#2a1a12', skin: '#f2c89b' },
};

// NPCが立ち止まったときにつぶやくセリフ（マップごと）
const NPC_LINES = {
  'grand-hotel-lobby': {
    guestA: ['このロビー、まるで映画の世界ね', 'チェックインはフロントでどうぞ', '屏風の富士山、見事ねえ'],
    guestB: ['鯉がゆったり泳いでる…癒される', '赤絨毯がふかふかで気持ちいい', 'シャンデリアがきれいだなあ'],
    guestC: ['盆栽の形、見事だわ', 'ロビーの香りが落ち着く…', 'ソファでひと休みしよう'],
    staff: ['いらっしゃいませ。お部屋までご案内します', 'エレベーターは奥にございます', '何かお困りでしたらフロントまでどうぞ'],
  },
  seaside: {
    guestA: ['潮の香りがするね', '桟橋の先は気持ちいいよ', '波の音を聞いてると眠くなる…'],
    guestB: ['海の家のかき氷、おすすめだよ', 'パラソルの下は涼しいなあ', '夕方の海もきれいだよ'],
    guestC: ['ヤシの木が南国みたい', '砂浜がさらさらで気持ちいい'],
    staff: ['かき氷と焼きそば、どうぞ！', '浮き輪の貸し出しもしてますよ'],
  },
  plaza: {
    guestA: ['噴水の音が心地いい', '商店街をぶらぶらしてるんだ'],
    guestB: ['広場のベンチでひと休み', '街灯がともり始めたね'],
    guestC: ['噴水の前は待ち合わせ場所だよ'],
    staff: ['いらっしゃいませ！お土産いかがですか'],
  },
};

export class Game {
  constructor(canvas, ui = {}) {
    this.canvas = canvas;
    this.ui = ui;
    this.renderer = new Renderer(canvas);
    this.input = new Input();
    if (ui.dpad) this.input.bindDpad(ui.dpad);
    if (ui.interactBtn) {
      ui.interactBtn.addEventListener('click', () => this.interact());
    }
    this.settings = { ...DEFAULT_SETTINGS };
    this.map = null;
    this.style = null;
    this.player = null;
    this.npcs = [];
    this.clock = 0;
    this.lastTs = 0;
    this._running = false;
    this.camera = { x: 0, y: 0 };
    this.particles = new Particles();
    this.dialogue = null;
    this.dialogueUntil = 0;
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
      vx: 0,
      vy: 0,
      moving: false,
      dir: 'down',
      walkPhase: 0,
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
        dir: 'down',
        walkPhase: Math.random() * 6,
        color: base.color || 'guestA',
        name: base.name || '宿泊客',
        bubble: null,
        bubbleUntil: 0,
        palette: NPC_PALETTES[base.color] || NPC_PALETTES.guestA,
      });
    }
    this.camera = { x: 0, y: 0 };
    this.particles.reset(map.id, this.settings.time);
    this.dialogue = null;
    this.updateDialogue();
    this.updateStatus();
  }

  updateStatus() {
    if (!this.ui.status) return;
    const mapName = (MAPS.find((m) => m.id === this.settings.map) || {}).name || this.settings.map;
    const styleName = (STYLES.find((s) => s.id === this.settings.style) || {}).name || this.settings.style;
    this.ui.status.textContent = `マップ：${mapName} ／ 画風：${styleName} ／ NPC：${this.npcs.length}人`;
  }

  updateDialogue() {
    if (!this.ui.dialogue) return;
    if (this.dialogue && this.clock < this.dialogueUntil) {
      this.ui.dialogue.textContent = `${this.dialogue.title} — ${this.dialogue.text}`;
      this.ui.dialogue.hidden = false;
    } else {
      this.ui.dialogue.hidden = true;
      if (this.dialogue && this.clock >= this.dialogueUntil) this.dialogue = null;
    }
  }

  // 一番近い調べられるものを探す。なければ null。
  nearestInteractable() {
    if (!this.map || !this.player) return null;
    const list = this.map.interactables || [];
    let best = null;
    let bestD = 1.8;
    for (const it of list) {
      const dx = it.x + 0.5 - this.player.x;
      const dy = it.y + 0.5 - this.player.y;
      const d = Math.hypot(dx, dy);
      if (d < bestD) { bestD = d; best = it; }
    }
    return best;
  }

  // 調べる・話す。近くに調べられるものがあれば会話文を出す。
  interact() {
    const it = this.nearestInteractable();
    if (!it) return null;
    this.dialogue = { title: it.title, text: it.text };
    this.dialogueUntil = this.clock + 6;
    this.updateDialogue();
    return this.dialogue;
  }

  tick(ts) {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0);
    this.lastTs = ts;
    this.clock += dt;
    if (!this.map || !this.style) return;
    if (this.input.consumeAction && this.input.consumeAction()) {
      this.interact();
    }
    this.updatePlayer(dt);
    this.updateNpcs(dt);
    this.particles.update(dt, this.map, this.style, this.settings.time, this.clock);
    this.updateCamera(dt);
    this.updateDialogue();
    this.renderer.draw({
      map: this.map,
      style: this.style,
      player: this.player,
      npcs: this.npcs,
      time: this.settings.time,
      clock: this.clock,
      camera: this.camera,
      particles: this.particles,
    });
  }

  updateCamera(dt) {
    const worldW = this.map.cols * TILE_SIZE;
    const worldH = this.map.rows * TILE_SIZE;
    const tx = Math.max(0, Math.min(Math.max(0, worldW - VIEW_W), this.player.x * TILE_SIZE - VIEW_W / 2));
    const ty = Math.max(0, Math.min(Math.max(0, worldH - VIEW_H), this.player.y * TILE_SIZE - VIEW_H / 2));
    const k = Math.min(1, dt * 6);
    this.camera.x += (tx - this.camera.x) * k;
    this.camera.y += (ty - this.camera.y) * k;
  }

  updatePlayer(dt) {
    const dir = this.input.dir();
    const p = this.player;
    const speed = 4.2; // タイル/秒
    // 加減速で滑らかに（急発進・急停止しない）
    const k = Math.min(1, dt * 12);
    p.vx += (dir.x * speed - p.vx) * k;
    p.vy += (dir.y * speed - p.vy) * k;
    const moving = Math.hypot(p.vx, p.vy) > 0.3;
    p.moving = moving;
    if (moving) {
      // 向き：大きい方の軸を優先
      if (Math.abs(p.vx) > Math.abs(p.vy)) p.dir = p.vx > 0 ? 'right' : 'left';
      else p.dir = p.vy > 0 ? 'down' : 'up';
      p.walkPhase += dt * 11;
    }
    const nx = p.x + p.vx * dt;
    if (canStand(this.map, nx, p.y)) p.x = nx;
    else p.vx = 0;
    const ny = p.y + p.vy * dt;
    if (canStand(this.map, p.x, ny)) p.y = ny;
    else p.vy = 0;
  }

  updateNpcs(dt) {
    for (const npc of this.npcs) {
      // プレイヤーが近くにいると、こちらを向いてふきだしを出すことがある
      const pdx = this.player.x - npc.x;
      const pdy = this.player.y - npc.y;
      const nearPlayer = Math.hypot(pdx, pdy) < 1.4;
      if (nearPlayer) {
        npc.dir = Math.abs(pdx) > Math.abs(pdy) ? (pdx > 0 ? 'right' : 'left') : (pdy > 0 ? 'down' : 'up');
        if (!npc.bubble && Math.random() < dt * 0.25) {
          this.say(npc);
        }
      }
      if (npc.pause > 0) {
        npc.pause -= dt;
        npc.moving = false;
        if (npc.pause > 0) continue;
        if (Math.random() < 0.4) this.say(npc);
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
      npc.moving = true;
      npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      npc.walkPhase += dt * 9;
      const step = (npc.speed * dt) / dist;
      const nx = npc.x + dx * step;
      const ny = npc.y + dy * step;
      if (canStand(this.map, nx, npc.y)) npc.x = nx;
      if (canStand(this.map, npc.x, ny)) npc.y = ny;
    }
  }

  say(npc) {
    const lines = (NPC_LINES[this.map.id] || {})[npc.color] || ['こんにちは'];
    npc.bubble = lines[Math.floor(Math.random() * lines.length)];
    npc.bubbleUntil = this.clock + 3;
  }
}
