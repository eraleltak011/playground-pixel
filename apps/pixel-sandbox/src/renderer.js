// Canvas 2D レンダラー。画像アセットを使わず、タイルとスプライトをコードで描く。
// 同じマップ構造を、画風JSONのパレット・描画フラグだけで描き分ける。
// quality-pass-1: 描き込み・光と影・時間帯の違いを強化。カメラ（ビューポート768x512）
// とパーティクル、NPCのふきだし、キャラの向き・歩行アニメに対応。
import { TILE_SIZE } from './config.js';
import { tileType } from './map-utils.js';

const T = TILE_SIZE;
export const VIEW_W = 768;
export const VIEW_H = 512;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this._time = 'day';
    this.cam = { x: 0, y: 0 };
  }

  resize(map) {
    // ビューポート固定。マップが大きい場合はカメラが追従する。
    this.canvas.width = VIEW_W;
    this.canvas.height = VIEW_H;
    this.map = map;
  }

  draw(state) {
    const { map, style, player, npcs, time, clock, camera, particles } = state;
    const ctx = this.ctx;
    this.c = style.colors;
    this.style = style;
    this.map = map;
    this.clock = clock;
    this._time = time;
    const cam = camera || { x: 0, y: 0 };
    this.cam = cam;
    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    // 視界内のタイルだけ描く
    const x0 = Math.max(0, Math.floor(cam.x / T) - 1);
    const x1 = Math.min(map.cols - 1, Math.ceil((cam.x + VIEW_W) / T) + 1);
    const y0 = Math.max(0, Math.floor(cam.y / T) - 1);
    const y1 = Math.min(map.rows - 1, Math.ceil((cam.y + VIEW_H) / T) + 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        this.drawTile(x, y, tileType(map, x, y));
      }
    }
    this.drawDecor(map);
    if (particles) this.drawParticles(particles);
    for (const npc of npcs) this.drawCharacter(npc, false);
    this.drawCharacter(player, true);
    for (const npc of npcs) this.drawBubble(npc);
    ctx.restore();
    this.drawTimeOverlay(map, time);
  }

  // ---- low-level helpers ----
  rect(x, y, w, h, fill) {
    const ctx = this.ctx;
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    this.strokeRect(x, y, w, h);
  }
  strokeRect(x, y, w, h) {
    if (!this.style.render.outline) return;
    const ctx = this.ctx;
    ctx.strokeStyle = this.style.colors.outline;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
  circle(cx, cy, r, fill) {
    const ctx = this.ctx;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  line(x1, y1, x2, y2, color, width = 2) {
    const ctx = this.ctx;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  // 決定的な「ランダム」：同じタイルは毎フレーム同じ模様になる
  hash(tx, ty, n) {
    return ((tx * 73 + ty * 149 + n * 31) % 100) / 100;
  }
  px(tx) { return tx * T; }
  py(ty) { return ty * T; }
  lightBoost(time) {
    return time === 'night' ? 2.2 : time === 'evening' ? 1.4 : 1;
  }

  // ---- tiles ----
  drawTile(tx, ty, type) {
    const c = this.c;
    const x = this.px(tx);
    const y = this.py(ty);
    switch (type) {
      case 'wall': {
        this.rect(x, y, T, T, c.wall);
        this.line(x + 8, y + 2, x + 8, y + T - 8, 'rgba(0,0,0,0.18)', 1);
        this.line(x + 20, y + 2, x + 20, y + T - 8, 'rgba(0,0,0,0.18)', 1);
        this.line(x, y + 4, x + T, y + 4, 'rgba(255,235,180,0.25)', 1);
        this.rect(x, y + T - 6, T, 6, c.wallTrim);
        break;
      }
      case 'shoji': {
        this.rect(x, y, T, T, c.shoji);
        this.line(x + T / 2, y, x + T / 2, y + T, c.shojiLine, 2);
        this.line(x, y + T / 3, x + T, y + T / 3, c.shojiLine, 1);
        this.line(x, y + (2 * T) / 3, x + T, y + (2 * T) / 3, c.shojiLine, 1);
        if (this._time === 'night' || this._time === 'evening') {
          this.rect(x + 4, y + 4, T - 8, T - 8, 'rgba(255,200,110,0.12)');
        }
        break;
      }
      case 'screen': {
        this.rect(x, y, T, T, c.screenBg);
        this.line(x + 5, y + T - 8, x + 12, y + 12, '#5a4a22', 2);
        this.circle(x + 8, y + 12, 4, '#4a6b2e');
        this.circle(x + 14, y + 10, 3, '#4a6b2e');
        const ctx = this.ctx;
        ctx.fillStyle = c.screenBlue;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + T - 6);
        ctx.lineTo(x + T / 2, y + 8);
        ctx.lineTo(x + T - 4, y + T - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(x + T / 2 - 5, y + 13);
        ctx.lineTo(x + T / 2, y + 8);
        ctx.lineTo(x + T / 2 + 5, y + 13);
        ctx.closePath();
        ctx.fill();
        this.circle(x + 7, y + 9, 2.5, '#f4a7c3');
        this.circle(x + T - 7, y + 12, 2.5, '#f4a7c3');
        this.circle(x + T - 9, y + 7, 2, '#ffffff');
        this.circle(x + T - 6, y + 6, 3, '#e8b830');
        break;
      }
      case 'stairs': {
        this.rect(x, y, T, T, c.carpet);
        this.line(x, y + 8, x + T, y + 8, c.carpetGold, 2);
        this.line(x, y + 20, x + T, y + 20, c.carpetGold, 2);
        this.line(x, y + 14, x + T, y + 14, 'rgba(0,0,0,0.20)', 1);
        this.line(x + 3, y, x + 3, y + T, c.carpetBorder, 2);
        this.line(x + T - 3, y, x + T - 3, y + T, c.carpetBorder, 2);
        this.circle(x + 6, y + 14, 1.5, c.carpetGold);
        this.circle(x + T - 6, y + 14, 1.5, c.carpetGold);
        break;
      }
      case 'front-desk': {
        this.rect(x, y, T, T, c.wood);
        this.rect(x, y + 6, T, T - 12, c.table);
        this.line(x, y + 6, x + T, y + 6, c.gold, 2);
        this.circle(x + 7, y + 12, 3, c.gold);
        this.circle(x + T - 8, y + 10, 3, '#f4a7c3');
        this.circle(x + T - 8, y + 14, 2, '#ffffff');
        this.rect(x + T / 2 - 6, y + 9, 12, 2, c.gold);
        this.circle(x + T / 2, y + T / 2 + 2, 3, c.gold);
        break;
      }
      case 'elevator': {
        this.rect(x, y, T, T, c.elevatorDark);
        this.rect(x + 3, y + 2, T - 6, T - 4, c.elevator);
        this.line(x + 9, y + 4, x + 9, y + T - 4, 'rgba(255,240,180,0.55)', 2);
        this.line(x + T / 2, y + 2, x + T / 2, y + T - 2, c.elevatorDark, 2);
        const ctx = this.ctx;
        ctx.fillStyle = c.elevatorDark;
        ctx.beginPath();
        ctx.moveTo(x + T / 2, y + 8);
        ctx.lineTo(x + T / 2 - 4, y + 14);
        ctx.lineTo(x + T / 2 + 4, y + 14);
        ctx.closePath();
        ctx.fill();
        this.circle(x + T - 6, y + 6, 1.5, '#ffe9a8');
        break;
      }
      case 'pond': {
        this.rect(x, y, T, T, c.water);
        this.line(x, y + 1, x + T, y + 1, c.stone, 2);
        const ctx = this.ctx;
        const ph = (this.clock * 0.7 + (tx + ty) * 0.6) % 1;
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x + T / 2, y + T / 2, 3 + ph * 12, 0, Math.PI * 2);
        ctx.stroke();
        const wob = Math.sin(this.clock * 2 + tx + ty) * 3;
        this.circle(x + 10 + wob, y + 12, 4, c.koi);
        this.line(x + 6 + wob, y + 12, x + 3 + wob, y + 9, c.koi, 2);
        this.line(x + 6 + wob, y + 12, x + 3 + wob, y + 15, c.koi, 2);
        this.circle(x + 22 - wob, y + 20, 3, '#ffffff');
        this.circle(x + 24, y + 8, 3, c.leaf);
        break;
      }
      case 'fountain': {
        this.rect(x, y, T, T, c.stone);
        this.circle(x + T / 2, y + T / 2, 11, c.fountain);
        this.circle(x + T / 2, y + T / 2, 5, c.water);
        const ph = (this.clock * 1.2 + tx) % 1;
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x + T / 2, y + T / 2, 6 + ph * 5, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'sea': {
        this.rect(x, y, T, T, c.sea);
        for (let i = 0; i < 3; i++) {
          const off = Math.sin(this.clock * 1.5 + ty * 2 + i * 1.3) * 2;
          this.line(x + 3, y + 7 + i * 9 + off, x + T - 3, y + 7 + i * 9 + off, i === 1 ? c.seaFoam : c.seaDark, 1);
        }
        if (this.hash(tx, ty, 1) > 0.6) {
          this.circle(x + 8 + this.hash(tx, ty, 2) * 16, y + 8 + this.hash(tx, ty, 3) * 16, 1.5, 'rgba(255,255,255,0.7)');
        }
        break;
      }
      case 'sofa': {
        this.rect(x + 3, y + T - 5, 3, 4, c.wood);
        this.rect(x + T - 6, y + T - 5, 3, 4, c.wood);
        this.rect(x, y + 4, T, T - 8, c.sofa);
        this.rect(x + 4, y + 8, T - 8, T - 16, c.sofaDark);
        this.circle(x + T / 2 - 5, y + T / 2, 1.5, 'rgba(0,0,0,0.25)');
        this.circle(x + T / 2 + 5, y + T / 2, 1.5, 'rgba(0,0,0,0.25)');
        this.circle(x + 8, y + T / 2, 3, c.carpet);
        this.circle(x + T - 8, y + T / 2, 3, c.carpet);
        this.rect(x + 5, y + 6, 8, 6, '#f5e6c8');
        break;
      }
      case 'bench': {
        this.rect(x + 2, y + 6, T - 4, T - 12, c.bench);
        this.line(x + 2, y + T / 2 - 2, x + T - 2, y + T / 2 - 2, c.benchDark, 2);
        this.line(x + 2, y + T / 2 + 3, x + T - 2, y + T / 2 + 3, c.benchDark, 2);
        this.rect(x + 4, y + T - 5, 3, 4, c.benchDark);
        this.rect(x + T - 7, y + T - 5, 3, 4, c.benchDark);
        break;
      }
      case 'table': {
        this.rect(x + 5, y + 5, T - 10, T - 10, c.table);
        this.circle(x + T / 2, y + T / 2, 3, '#ffffff');
        this.circle(x + T / 2 + 5, y + T / 2 - 4, 2, '#f4a7c3');
        this.line(x + T / 2, y + 6, x + T - 2, y + 6, 'rgba(255,240,180,0.5)', 1);
        break;
      }
      case 'plant':
      case 'palm':
      case 'tree': {
        if (type === 'palm') {
          this.line(x + T / 2, y + T - 6, x + T / 2 + 3, y + 10, c.wood, 3);
          this.line(x + T / 2, y + 10, x + 4, y + 4, c.leaf, 2);
          this.line(x + T / 2, y + 10, x + T - 4, y + 4, c.leaf, 2);
          this.line(x + T / 2, y + 10, x + T / 2, y + 2, c.leafLight, 2);
        } else {
          this.line(x + T / 2, y + T - 4, x + T / 2, y + 14, c.wood, 3);
        }
        this.rect(x + 9, y + 20, T - 18, 8, c.plantPot);
        this.line(x + 9, y + 22, x + T - 9, y + 22, c.gold, 1);
        this.circle(x + T / 2, y + 12, 9, c.leaf);
        this.circle(x + 10, y + 8, 6, c.leafLight);
        this.circle(x + T - 9, y + 9, 6, c.leaf);
        this.circle(x + T / 2, y + 6, 4, c.leafLight);
        break;
      }
      case 'lantern': {
        const flick = 0.85 + 0.15 * Math.sin(this.clock * 7 + tx * 3 + ty);
        this.rect(x + 13, y + 16, 6, T - 16, c.wood);
        this.rect(x + 7, y + 4, T - 14, 14, c.doorGlass);
        this.line(x + 7, y + 11, x + T - 7, y + 11, c.wood, 2);
        this.line(x + T / 2, y + 4, x + T / 2, y + 18, c.wood, 1);
        if (this.style.render.glow) {
          const ctx = this.ctx;
          const prev = ctx.globalAlpha;
          ctx.globalAlpha = flick;
          this.glow(x + T / 2, y + 11, 26 * this.lightBoost(this._time), 'rgba(255, 200, 110, 0.25)');
          ctx.globalAlpha = prev;
        }
        break;
      }
      case 'doors': {
        this.rect(x, y, T, T, c.doorWood);
        this.rect(x + 4, y + 3, T / 2 - 6, T - 6, c.doorGlass);
        this.rect(x + T / 2 + 2, y + 3, T / 2 - 6, T - 6, c.doorGlass);
        this.line(x + 7, y + T - 6, x + 12, y + 5, 'rgba(255,255,255,0.5)', 2);
        this.line(x + T - 9, y + T - 6, x + T - 4, y + 5, 'rgba(255,255,255,0.35)', 1);
        this.circle(x + T / 2 - 2, y + T / 2, 2, c.gold);
        this.circle(x + T / 2 + 2, y + T / 2, 2, c.gold);
        this.line(x, y + 2, x + T, y + 2, c.gold, 2);
        break;
      }
      case 'carpet': {
        this.rect(x, y, T, T, c.carpet);
        if ((tx + ty) % 2 === 0) {
          this.drawSakura(x + T / 2, y + T / 2, 4, 'rgba(212,175,55,0.5)');
        }
        const m = this.map;
        if (tileType(m, tx, ty - 1) !== 'carpet' && tileType(m, tx, ty - 1) !== 'medallion') this.line(x, y + 2, x + T, y + 2, c.carpetBorder, 2);
        if (tileType(m, tx, ty + 1) !== 'carpet' && tileType(m, tx, ty + 1) !== 'medallion') this.line(x, y + T - 2, x + T, y + T - 2, c.carpetBorder, 2);
        break;
      }
      case 'medallion': {
        this.rect(x, y, T, T, c.medallion);
        const m = this.map;
        const left = tileType(m, tx - 1, ty) === 'medallion';
        const above = tileType(m, tx, ty - 1) === 'medallion';
        if (!left && !above) {
          const cx = x + T;
          const cy = y + T;
          this.circle(cx, cy, T - 4, c.medallion);
          const ctx = this.ctx;
          ctx.strokeStyle = c.gold;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, T - 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(201,162,39,0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, T - 11, 0, Math.PI * 2);
          ctx.stroke();
          this.drawSakura(cx, cy, 13, c.medallionPetal);
        } else {
          this.drawSakura(x + T / 2, y + T / 2, 5, c.medallionPetal);
        }
        break;
      }
      case 'shop': {
        this.rect(x, y, T, T, c.wood);
        for (let i = 0; i < 4; i++) {
          this.rect(x + i * 8, y, 4, 8, i % 2 === 0 ? c.carpet : '#f5e6c8');
        }
        this.rect(x + 4, y + 14, T - 8, T - 18, c.doorGlass);
        this.circle(x + 9, y + 20, 2, '#f4a7c3');
        this.circle(x + T - 9, y + 20, 2, '#ffffff');
        this.line(x + 4, y + 12, x + T - 4, y + 12, c.gold, 1);
        break;
      }
      case 'pier': {
        this.rect(x, y, T, T, c.bench);
        this.line(x, y + 10, x + T, y + 10, c.benchDark, 1);
        this.line(x, y + 22, x + T, y + 22, c.benchDark, 1);
        this.line(x + 2, y, x + 2, y + T, 'rgba(0,0,0,0.15)', 1);
        this.line(x + T - 2, y, x + T - 2, y + T, 'rgba(0,0,0,0.15)', 1);
        this.circle(x + 4, y + 4, 1.5, c.benchDark);
        this.circle(x + T - 4, y + 4, 1.5, c.benchDark);
        break;
      }
      case 'umbrella': {
        this.rect(x, y, T, T, (tx + ty) % 2 === 0 ? c.sand : c.floorB);
        this.line(x + T / 2, y + 8, x + T / 2, y + T - 2, c.wood, 2);
        const ctx = this.ctx;
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i % 2 === 0 ? c.umbrella : c.umbrellaAlt;
          ctx.beginPath();
          ctx.moveTo(x + T / 2, y + 6);
          ctx.lineTo(x + 3 + i * 7, y + 14);
          ctx.lineTo(x + 3 + (i + 1) * 7, y + 14);
          ctx.closePath();
          ctx.fill();
        }
        this.circle(x + T / 2, y + 6, 2, c.gold);
        break;
      }
      case 'sand': {
        this.rect(x, y, T, T, (tx + ty) % 2 === 0 ? c.sand : c.floorB);
        if (this.hash(tx, ty, 1) > 0.7) this.circle(x + 8 + this.hash(tx, ty, 2) * 16, y + 8 + this.hash(tx, ty, 3) * 16, 1.5, '#ffffff');
        if (this.hash(tx, ty, 4) > 0.8) this.circle(x + 6, y + 20, 1, 'rgba(0,0,0,0.15)');
        break;
      }
      case 'stone': {
        this.rect(x, y, T, T, (tx + ty) % 2 === 0 ? c.stone : c.floorA);
        this.line(x, y + T / 2, x + T, y + T / 2, 'rgba(0,0,0,0.10)', 1);
        this.line(x + T / 2, y, x + T / 2, y + T / 2, 'rgba(0,0,0,0.10)', 1);
        break;
      }
      case 'marble':
      default: {
        const alt = (tx + ty) % 2 === 0;
        this.rect(x, y, T, T, alt ? c.floorA : c.floorB);
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(120,100,70,0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + this.hash(tx, ty, 1) * T, y);
        ctx.lineTo(x + this.hash(tx, ty, 2) * T, y + T);
        ctx.stroke();
        if (this.hash(tx, ty, 3) > 0.75) {
          this.circle(x + 10 + this.hash(tx, ty, 4) * 12, y + 10 + this.hash(tx, ty, 5) * 12, 1.5, 'rgba(201,162,39,0.5)');
        }
        if (this.style.render.checker) {
          this.line(x, y + T - 1, x + T, y + T - 1, 'rgba(0,0,0,0.06)', 1);
          this.line(x + T - 1, y, x + T - 1, y + T, 'rgba(0,0,0,0.06)', 1);
        }
        break;
      }
    }
  }

  drawSakura(cx, cy, r, color) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      this.circle(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.5, color);
    }
    this.circle(cx, cy, r * 0.28, this.c.gold);
  }

  glow(cx, cy, r, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawParticles(particles) {
    const ctx = this.ctx;
    const pixel = this.style.id === 'pixel-mother2';
    for (const p of particles.list) {
      const alpha = Math.max(0, Math.min(1, p.life / 2));
      const sx = p.x + (p.kind === 'petal' ? Math.sin(p.sway) * 6 : 0);
      if (p.kind === 'petal') {
        ctx.fillStyle = this.c.petal || '#f4a7c3';
        if (pixel) ctx.fillRect(sx - 2, p.y - 2, 4, 3);
        else { ctx.globalAlpha = alpha; this.circle(sx, p.y, p.size, this.c.petal || '#f4a7c3'); ctx.globalAlpha = 1; }
      } else if (p.kind === 'sparkle') {
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(p.tw));
        ctx.fillStyle = this.c.sparkle || '#fff2c0';
        ctx.globalAlpha = alpha * tw;
        if (pixel) ctx.fillRect(p.x - 1, p.y - 1, 3, 3);
        else this.circle(p.x, p.y, p.size, this.c.sparkle || '#fff2c0');
        ctx.globalAlpha = 1;
      } else if (p.kind === 'spray') {
        ctx.fillStyle = this.c.spray || '#ffffff';
        ctx.globalAlpha = alpha;
        ctx.fillRect(p.x - 1, p.y - 1, 3, 3);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'firefly') {
        const tw = 0.5 + 0.5 * Math.sin(p.tw + this.clock);
        ctx.fillStyle = '#d8f080';
        ctx.globalAlpha = alpha * tw;
        this.circle(p.x, p.y, p.size, '#d8f080');
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = 'rgba(255,230,170,0.7)';
        ctx.globalAlpha = alpha * 0.6;
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
        ctx.globalAlpha = 1;
      }
    }
  }

  drawDecor(map) {
    for (const d of map.decor || []) {
      if (d.type === 'chandelier') {
        const cx = d.x * T;
        const cy = d.y * T;
        const ctx = this.ctx;
        this.line(cx, 0, cx, cy - 8, this.c.gold, 2);
        this.circle(cx, cy - 4, 12, this.c.gold);
        this.circle(cx, cy - 4, 7, '#fff2c0');
        this.circle(cx, cy + 6, 16, this.c.gold);
        this.circle(cx, cy + 6, 10, '#fff2c0');
        for (let i = -2; i <= 2; i++) {
          const tw = 0.6 + 0.4 * Math.sin(this.clock * 3 + i * 1.7);
          ctx.globalAlpha = tw;
          this.circle(cx + i * 9, cy + 14, 3, '#ffffff');
          ctx.globalAlpha = 1;
        }
        if (this.style.render.glow) {
          this.glow(cx, cy, 46, 'rgba(255, 220, 130, 0.22)');
          this.glow(cx, cy + 150, 70, 'rgba(255, 220, 130, 0.10)');
        }
      } else if (d.type === 'sun') {
        const cx = d.x * T;
        const cy = d.y * T;
        this.circle(cx, cy, 18, '#ffd76a');
        this.circle(cx, cy, 13, '#fff2c0');
        if (this.style.render.glow) this.glow(cx, cy, 44, 'rgba(255, 220, 110, 0.30)');
      }
    }
  }

  drawCharacter(actor, isPlayer) {
    const ctx = this.ctx;
    const x = actor.x * T;
    const y = actor.y * T;
    const dir = actor.dir || 'down';
    const phase = actor.walkPhase || 0;
    const bob = actor.moving ? Math.sin(phase) * 1.5 : Math.sin(this.clock * 2) * 0.5;
    const step = actor.moving ? Math.sin(phase) * 3 : 0;
    const pal = actor.palette;
    if (this.style.render.shadow) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y + 11, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = pal.hair;
    if (dir === 'left' || dir === 'right') {
      ctx.fillRect(x - 5 + step, y + 8, 4, 3);
      ctx.fillRect(x + 1 - step, y + 8, 4, 3);
    } else {
      ctx.fillRect(x - 6, y + 8 + Math.max(0, step), 4, 3);
      ctx.fillRect(x + 2, y + 8 + Math.max(0, -step), 4, 3);
    }
    this.rect(x - 7, y - 4 + bob, 14, 13, pal.cloth);
    this.rect(x - 7, y + 4 + bob, 14, 2, pal.clothTrim);
    this.circle(x, y - 9 + bob, 7, pal.skin);
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(x, y - 10 + bob, 7, Math.PI, 0);
    ctx.fill();
    this.rect(x - 7, y - 11 + bob, 14, 3, pal.hair);
    if (dir === 'left') this.rect(x - 7, y - 9 + bob, 3, 5, pal.hair);
    if (dir === 'right') this.rect(x + 4, y - 9 + bob, 3, 5, pal.hair);
    ctx.fillStyle = '#241a12';
    if (dir === 'up') {
      // 後ろ姿：目は描かない
    } else if (dir === 'left') {
      ctx.fillRect(x - 4, y - 10 + bob, 2, 2);
    } else if (dir === 'right') {
      ctx.fillRect(x + 2, y - 10 + bob, 2, 2);
    } else {
      ctx.fillRect(x - 4, y - 10 + bob, 2, 2);
      ctx.fillRect(x + 2, y - 10 + bob, 2, 2);
    }
    if (isPlayer) {
      this.drawSakura(x, y - 20 + bob, 3.5, '#f4a7c3');
    }
    if (this.style.render.outline) {
      ctx.strokeStyle = this.style.colors.outline;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 7, y - 4 + bob, 14, 13);
    }
  }

  drawBubble(npc) {
    if (!npc.bubble || this.clock > (npc.bubbleUntil || 0)) return;
    const ctx = this.ctx;
    const x = npc.x * T;
    const y = npc.y * T - 30;
    const text = npc.bubble;
    const w = Math.min(180, text.length * 7 + 16);
    const h = 22;
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.fillRect(x - w / 2, y - h, w, h);
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - w / 2, y - h, w, h);
    ctx.fillStyle = '#241a12';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text.length > 24 ? text.slice(0, 24) + '…' : text, x, y - 7);
    ctx.textAlign = 'left';
  }

  drawTimeOverlay(map, time) {
    this._time = time;
    const ctx = this.ctx;
    const w = VIEW_W;
    const h = VIEW_H;
    if (time === 'evening') {
      ctx.fillStyle = 'rgba(255, 140, 60, 0.16)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 170, 80, 0.08)';
      ctx.fillRect(0, 0, w, 60);
    } else if (time === 'night') {
      ctx.fillStyle = 'rgba(12, 14, 58, 0.38)';
      ctx.fillRect(0, 0, w, h);
      const cam = this.cam || { x: 0, y: 0 };
      for (let y = 0; y < map.rows; y++) {
        for (let x = 0; x < map.cols; x++) {
          if (tileType(map, x, y) === 'lantern') {
            this.glow(x * T + T / 2 - cam.x, y * T + 11 - cam.y, 40, 'rgba(255, 200, 110, 0.30)');
          }
        }
      }
      for (const d of map.decor || []) {
        if (d.type === 'chandelier') {
          this.glow(d.x * T - cam.x, d.y * T - cam.y, 90, 'rgba(255, 220, 130, 0.16)');
        }
      }
    }
  }
}
