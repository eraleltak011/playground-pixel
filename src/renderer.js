// Canvas 2D レンダラー。画像アセットを使わず、タイルとスプライトをコードで描く。
// 同じマップ構造を、画風JSONのパレット・描画フラグだけで描き分ける。
import { TILE_SIZE } from './config.js';
import { tileType } from './map-utils.js';

const T = TILE_SIZE;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize(map) {
    this.canvas.width = map.cols * T;
    this.canvas.height = map.rows * T;
  }

  draw(state) {
    const { map, style, player, npcs, time, clock } = state;
    const ctx = this.ctx;
    this.c = style.colors;
    this.style = style;
    this.map = map;
    this.clock = clock;
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        this.drawTile(x, y, tileType(map, x, y));
      }
    }
    this.drawDecor(map);
    for (const npc of npcs) this.drawCharacter(npc, false);
    this.drawCharacter(player, true);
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
  px(tx) { return tx * T; }
  py(ty) { return ty * T; }

  // ---- tiles ----
  drawTile(tx, ty, type) {
    const c = this.c;
    const x = this.px(tx);
    const y = this.py(ty);
    const s = this.style.render;
    switch (type) {
      case 'wall': {
        this.rect(x, y, T, T, c.wall);
        this.rect(x, y + T - 6, T, 6, c.wallTrim);
        break;
      }
      case 'shoji': {
        this.rect(x, y, T, T, c.shoji);
        this.line(x + T / 2, y, x + T / 2, y + T, c.shojiLine, 2);
        this.line(x, y + T / 3, x + T, y + T / 3, c.shojiLine, 1);
        this.line(x, y + (2 * T) / 3, x + T, y + (2 * T) / 3, c.shojiLine, 1);
        break;
      }
      case 'screen': {
        this.rect(x, y, T, T, c.screenBg);
        // 富士山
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
        // 桜の点々
        this.circle(x + 7, y + 9, 2.5, '#f4a7c3');
        this.circle(x + T - 7, y + 12, 2.5, '#f4a7c3');
        this.circle(x + T - 9, y + 7, 2, '#ffffff');
        break;
      }
      case 'stairs': {
        this.rect(x, y, T, T, c.carpet);
        this.line(x, y + 8, x + T, y + 8, c.carpetGold, 2);
        this.line(x, y + 20, x + T, y + 20, c.carpetGold, 2);
        this.line(x + 3, y, x + 3, y + T, c.carpetBorder, 2);
        this.line(x + T - 3, y, x + T - 3, y + T, c.carpetBorder, 2);
        break;
      }
      case 'front-desk': {
        this.rect(x, y, T, T, c.wood);
        this.rect(x, y + 6, T, T - 12, c.table);
        this.line(x, y + 6, x + T, y + 6, c.gold, 2);
        this.circle(x + T / 2, y + T / 2, 3, c.gold);
        break;
      }
      case 'elevator': {
        this.rect(x, y, T, T, c.elevatorDark);
        this.rect(x + 3, y + 2, T - 6, T - 4, c.elevator);
        this.line(x + T / 2, y + 2, x + T / 2, y + T - 2, c.elevatorDark, 2);
        // 上向き三角
        const ctx = this.ctx;
        ctx.fillStyle = c.elevatorDark;
        ctx.beginPath();
        ctx.moveTo(x + T / 2, y + 8);
        ctx.lineTo(x + T / 2 - 4, y + 14);
        ctx.lineTo(x + T / 2 + 4, y + 14);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'pond': {
        this.rect(x, y, T, T, c.water);
        const wob = Math.sin(this.clock * 2 + tx + ty) * 3;
        this.circle(x + 10 + wob, y + 12, 4, c.koi);
        this.circle(x + 22 - wob, y + 20, 3, c.koi);
        this.line(x + 4, y + 6, x + T - 4, y + 6, c.seaDark, 1);
        break;
      }
      case 'fountain': {
        this.rect(x, y, T, T, c.stone);
        this.circle(x + T / 2, y + T / 2, 11, c.fountain);
        this.circle(x + T / 2, y + T / 2, 5, c.water);
        break;
      }
      case 'sea': {
        this.rect(x, y, T, T, c.sea);
        const off = Math.sin(this.clock * 1.5 + ty * 2) * 2;
        this.line(x + 4, y + 10 + off, x + T - 4, y + 10 + off, c.seaDark, 1);
        this.line(x + 8, y + 20 + off, x + T - 8, y + 20 + off, c.seaDark, 1);
        break;
      }
      case 'sofa': {
        this.rect(x, y + 4, T, T - 8, c.sofa);
        this.rect(x + 4, y + 8, T - 8, T - 16, c.sofaDark);
        this.circle(x + 8, y + T / 2, 3, c.carpet);
        this.circle(x + T - 8, y + T / 2, 3, c.carpet);
        break;
      }
      case 'bench': {
        this.rect(x, y + 6, T, T - 12, c.bench);
        this.line(x, y + T / 2, x + T, y + T / 2, c.benchDark, 2);
        break;
      }
      case 'table': {
        this.rect(x + 5, y + 5, T - 10, T - 10, c.table);
        this.circle(x + T / 2, y + T / 2, 3, '#ffffff');
        break;
      }
      case 'plant':
      case 'palm':
      case 'tree': {
        this.rect(x + 9, y + 20, T - 18, 8, c.plantPot);
        this.circle(x + T / 2, y + 12, 9, c.leaf);
        this.circle(x + 10, y + 8, 6, c.leafLight);
        this.circle(x + T - 9, y + 9, 6, c.leaf);
        break;
      }
      case 'lantern': {
        this.rect(x + 13, y + 16, 6, T - 16, c.wood);
        this.rect(x + 7, y + 4, T - 14, 14, c.doorGlass);
        this.line(x + 7, y + 11, x + T - 7, y + 11, c.wood, 2);
        if (this.style.render.glow) this.glow(x + T / 2, y + 11, 26, 'rgba(255, 200, 110, 0.25)');
        break;
      }
      case 'doors': {
        this.rect(x, y, T, T, c.doorWood);
        this.rect(x + 4, y + 3, T / 2 - 6, T - 6, c.doorGlass);
        this.rect(x + T / 2 + 2, y + 3, T / 2 - 6, T - 6, c.doorGlass);
        this.circle(x + T / 2 - 2, y + T / 2, 2, c.gold);
        this.circle(x + T / 2 + 2, y + T / 2, 2, c.gold);
        break;
      }
      case 'carpet': {
        this.rect(x, y, T, T, c.carpet);
        // 絨毯の縁取りは、隣が絨毯でない側だけ引く
        const m = this.map;
        if (tileType(m, tx, ty - 1) !== 'carpet' && tileType(m, tx, ty - 1) !== 'medallion') this.line(x, y + 2, x + T, y + 2, c.carpetBorder, 2);
        if (tileType(m, tx, ty + 1) !== 'carpet' && tileType(m, tx, ty + 1) !== 'medallion') this.line(x, y + T - 2, x + T, y + T - 2, c.carpetBorder, 2);
        break;
      }
      case 'medallion': {
        this.rect(x, y, T, T, c.medallion);
        // 2x2ブロックの左上タイルで、中央に大きな桜を描く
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
          this.drawSakura(cx, cy, 13, c.medallionPetal);
        } else {
          this.drawSakura(x + T / 2, y + T / 2, 5, c.medallionPetal);
        }
        break;
      }
      case 'shop': {
        this.rect(x, y, T, T, c.wood);
        this.rect(x, y, T, 8, c.carpet);
        this.rect(x + 4, y + 14, T - 8, T - 18, c.doorGlass);
        break;
      }
      case 'pier': {
        this.rect(x, y, T, T, c.bench);
        this.line(x, y + 10, x + T, y + 10, c.benchDark, 1);
        this.line(x, y + 22, x + T, y + 22, c.benchDark, 1);
        break;
      }
      case 'sand':
        this.rect(x, y, T, T, (tx + ty) % 2 === 0 ? c.sand : c.floorB);
        break;
      case 'stone':
        this.rect(x, y, T, T, (tx + ty) % 2 === 0 ? c.stone : c.floorA);
        break;
      case 'marble':
      default: {
        const alt = (tx + ty) % 2 === 0;
        this.rect(x, y, T, T, alt ? c.floorA : c.floorB);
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

  drawDecor(map) {
    for (const d of map.decor || []) {
      if (d.type === 'chandelier') {
        const cx = d.x * T;
        const cy = d.y * T;
        const ctx = this.ctx;
        this.line(cx, 0, cx, cy - 8, this.c.gold, 2);
        this.circle(cx, cy, 16, this.c.gold);
        this.circle(cx, cy, 10, '#fff2c0');
        for (let i = -2; i <= 2; i++) this.circle(cx + i * 9, cy + 8, 3, '#ffffff');
        if (this.style.render.glow) this.glow(cx, cy, 46, 'rgba(255, 220, 130, 0.22)');
      }
    }
  }

  drawCharacter(actor, isPlayer) {
    const ctx = this.ctx;
    const c = this.c;
    const x = actor.x * T;
    const y = actor.y * T;
    const bob = actor.moving ? Math.sin(this.clock * 10) * 1.5 : 0;
    const pal = actor.palette;
    if (this.style.render.shadow) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y + 11, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 体
    this.rect(x - 7, y - 4 + bob, 14, 13, pal.cloth);
    // 金のトリム（リッチ）/ ベルト
    this.rect(x - 7, y + 4 + bob, 14, 2, pal.clothTrim);
    // 頭
    this.circle(x, y - 9 + bob, 7, pal.skin);
    // 髪
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(x, y - 10 + bob, 7, Math.PI, 0);
    ctx.fill();
    this.rect(x - 7, y - 11 + bob, 14, 3, pal.hair);
    if (isPlayer) {
      // プレイヤー目印：頭上に小さな桜
      this.drawSakura(x, y - 20 + bob, 3.5, '#f4a7c3');
    }
    if (this.style.render.outline) {
      ctx.strokeStyle = this.style.colors.outline;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 7, y - 4 + bob, 14, 13);
    }
  }

  drawTimeOverlay(map, time) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (time === 'evening') {
      ctx.fillStyle = 'rgba(255, 140, 60, 0.13)';
      ctx.fillRect(0, 0, w, h);
    } else if (time === 'night') {
      ctx.fillStyle = 'rgba(12, 14, 58, 0.34)';
      ctx.fillRect(0, 0, w, h);
      // 夜は行灯だけがほのかに光る
      for (let y = 0; y < map.rows; y++) {
        for (let x = 0; x < map.cols; x++) {
          if (tileType(map, x, y) === 'lantern') {
            this.glow(x * T + T / 2, y * T + 11, 34, 'rgba(255, 200, 110, 0.30)');
          }
        }
      }
    }
  }
}
