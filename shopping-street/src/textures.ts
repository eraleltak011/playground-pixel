// Procedural textures for the shopping street.
// Every texture is drawn on an offscreen canvas at runtime — no binary assets
// are committed. Backgrounds are full 480x704 paintings, sprites are small
// pixel-style canvases. Deterministic: seeded random, so day/evening/night
// variants line up exactly.
import Phaser from 'phaser';
import streetData from '../maps/street.json';
import { BG_KEYS, EXTRA_KEYS, SPRITE_KEYS } from './texture-keys.ts';

const W = 480;
const H = 704;

type Mode = 'day' | 'evening' | 'night';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function R(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function vgrad(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, stops: [number, string][]): void {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function speckle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colors: string[], n: number, rand: () => number): void {
  for (let i = 0; i < n; i++) {
    R(ctx, x + rand() * w, y + rand() * h, 1 + rand() * 2, 1 + rand() * 2, colors[Math.floor(rand() * colors.length)]);
  }
}

function vtext(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string): void {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px "Hiragino Mincho ProN", "Yu Mincho", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...text].forEach((ch, i) => ctx.fillText(ch, x, y + i * (size + 2)));
}

const PALETTES: Record<Mode, {
  sky: [number, string][]; sun: string; sunGlow: string; roof: string; roofDark: string;
  road: string; roadLine: string; walk: string; curb: string;
  windowLit: boolean; lanternGlow: string; haze: string;
}> = {
  day: {
    sky: [[0, '#8fb8dd'], [0.6, '#cfe3ee'], [1, '#f6d9a8']],
    sun: '#fff3c4', sunGlow: '#fff8dc', roof: '#7a6a62', roofDark: '#5d514b',
    road: '#54565c', roadLine: '#e8d98a', walk: '#97907f', curb: '#6e675c',
    windowLit: false, lanternGlow: '#ffd27a', haze: '#ffffff',
  },
  evening: {
    sky: [[0, '#e8705a'], [0.55, '#f0926a'], [1, '#7a4a6b']],
    sun: '#ffcf7a', sunGlow: '#ff9a5c', roof: '#54404e', roofDark: '#41303d',
    road: '#4a4448', roadLine: '#d8c06a', walk: '#7d7468', curb: '#5d544c',
    windowLit: true, lanternGlow: '#ffb85c', haze: '#ff9a6a',
  },
  night: {
    sky: [[0, '#0c1424'], [0.6, '#182642'], [1, '#2c3a5e']],
    sun: '#f2ead0', sunGlow: '#dfe8f2', roof: '#20242f', roofDark: '#171b25',
    road: '#33343c', roadLine: '#9a8f66', walk: '#55524a', curb: '#3e3b35',
    windowLit: true, lanternGlow: '#ff9a4a', haze: '#8fa3cc',
  },
};

interface ShopDef {
  side: 'left' | 'right'; y0: number; y1: number;
  wall: string; wallDark: string; awning: [string, string];
  sign: string; signColor: string;
  kind: 'bakery' | 'fish' | 'flower' | 'book' | 'ramen' | 'grocery';
}

const SHOPS: ShopDef[] = [
  { side: 'left', y0: 170, y1: 260, wall: '#e8dcc0', wallDark: '#cbb894', awning: ['#b03a2e', '#f2ead8'], sign: '麦の香', signColor: '#7a2a1e', kind: 'bakery' },
  { side: 'left', y0: 280, y1: 370, wall: '#7fa8b8', wallDark: '#5d8291', awning: ['#2e5f8a', '#e8f2f2'], sign: '魚政', signColor: '#17384e', kind: 'fish' },
  { side: 'left', y0: 390, y1: 480, wall: '#cfe3c0', wallDark: '#a8c294', awning: ['#4a7a3a', '#f2f2e0'], sign: '花かご', signColor: '#2e4a22', kind: 'flower' },
  { side: 'right', y0: 170, y1: 260, wall: '#8a6f52', wallDark: '#6b543d', awning: ['#6b4a2f', '#e8dcc0'], sign: '文月堂', signColor: '#f2e6c8', kind: 'book' },
  { side: 'right', y0: 280, y1: 370, wall: '#a83c2e', wallDark: '#7e2a20', awning: ['#a83c2e', '#f2ead8'], sign: '麺屋', signColor: '#ffe9a8', kind: 'ramen' },
  { side: 'right', y0: 390, y1: 480, wall: '#9dbb7a', wallDark: '#7a9a5c', awning: ['#4a7a3a', '#f2f2e0'], sign: '丸久', signColor: '#243d16', kind: 'grocery' },
];

function drawShop(ctx: CanvasRenderingContext2D, shop: ShopDef, pal: (typeof PALETTES)[Mode], mode: Mode, rand: () => number): void {
  const x = shop.side === 'left' ? 0 : 384;
  const w = 96;
  const { y0, y1 } = shop;
  const h = y1 - y0;
  // Wall with vertical shading.
  vgrad(ctx, x, y0, w, h, [[0, shop.wall], [1, shop.wallDark]]);
  // Dark edge toward the road.
  R(ctx, shop.side === 'left' ? x + w - 3 : x, y0, 3, h, 'rgba(0,0,0,0.25)');
  // Awning: striped band protruding toward the road.
  const ax = shop.side === 'left' ? x : x + 14;
  const aw = w - 14;
  const ay = y0 + 8;
  for (let i = 0; i < 8; i++) {
    R(ctx, ax + i * (aw / 8), ay, aw / 8 + 1, 16, shop.awning[i % 2]);
  }
  R(ctx, ax, ay + 16, aw, 3, 'rgba(0,0,0,0.35)');
  // Vertical sign board near the road edge.
  const sx = shop.side === 'left' ? x + w - 24 : x + 4;
  R(ctx, sx, y0 + 34, 20, 20 + shop.sign.length * 18, '#5d4028');
  R(ctx, sx + 2, y0 + 36, 16, 16 + shop.sign.length * 18, '#f2e6c8');
  vtext(ctx, shop.sign, sx + 10, y0 + 46, 15, shop.signColor);
  // Window with goods.
  const wx = shop.side === 'left' ? x + 8 : x + 12;
  const wy = y0 + 36;
  R(ctx, wx - 2, wy - 2, 76, 48, '#3a2e24');
  const lit = pal.windowLit;
  R(ctx, wx, wy, 72, 44, lit ? '#ffd98a' : '#dfe8ea');
  drawGoods(ctx, shop.kind, wx, wy, rand, lit, mode);
  // Noren curtain for ramen and fish shops.
  if (shop.kind === 'ramen' || shop.kind === 'fish') {
    const nx = shop.side === 'left' ? x + 30 : x + 34;
    const ncolor = shop.kind === 'ramen' ? '#a83c2e' : '#2e5f8a';
    for (let i = 0; i < 3; i++) R(ctx, nx + i * 12, ay + 19, 10, 18, ncolor);
    ctx.fillStyle = '#f2ead8';
    ctx.font = 'bold 11px "Hiragino Mincho ProN", serif';
    ctx.textAlign = 'center';
    ctx.fillText(shop.kind === 'ramen' ? '麺' : '魚', nx + 17, ay + 32);
  }
  // Door at the bottom of the shop.
  const dx = shop.side === 'left' ? x + 58 : x + 8;
  R(ctx, dx, y1 - 32, 30, 32, '#2e2620');
  R(ctx, dx + 3, y1 - 29, 24, 12, lit ? '#ffe9a8' : '#8a97a3');
  R(ctx, dx + 3, y1 - 14, 24, 11, '#241d18');
}

function drawGoods(ctx: CanvasRenderingContext2D, kind: ShopDef['kind'], x: number, y: number, rand: () => number, lit: boolean, mode: Mode): void {
  // Window interior is 72x44 at (x, y). Shelf line at y+26.
  R(ctx, x, y + 26, 72, 3, '#8a6a48');
  const dim = mode === 'night' ? 0.75 : 1;
  const shade = (c: string): string => (mode === 'night' ? c : c);
  void dim; void shade;
  if (kind === 'bakery') {
    for (let i = 0; i < 5; i++) ellipse(ctx, x + 10 + i * 13, y + 18, 6, 4, '#d8a860');
    for (let i = 0; i < 4; i++) ellipse(ctx, x + 14 + i * 15, y + 36, 7, 5, '#c08a3e');
  } else if (kind === 'fish') {
    R(ctx, x + 4, y + 14, 64, 14, '#bcd8e2');
    for (let i = 0; i < 4; i++) ellipse(ctx, x + 12 + i * 15, y + 21, 7, 3, '#dfe8ea');
    for (let i = 0; i < 3; i++) ellipse(ctx, x + 18 + i * 18, y + 36, 6, 3, '#e8b8a0');
  } else if (kind === 'flower') {
    const colors = ['#e86a8a', '#f2d24a', '#e8e8f2', '#e87a4a'];
    for (let i = 0; i < 6; i++) {
      const fx = x + 8 + i * 11;
      circle(ctx, fx, y + 16, 4, colors[i % 4]);
      R(ctx, fx - 1, y + 18, 2, 8, '#4a7a3a');
      circle(ctx, fx, y + 36, 4, colors[(i + 2) % 4]);
    }
  } else if (kind === 'book') {
    const colors = ['#a83c2e', '#2e5f8a', '#4a7a3a', '#d8a860', '#7a5a8a'];
    for (let i = 0; i < 9; i++) R(ctx, x + 5 + i * 7, y + 8 + (i % 3), 5, 18 - (i % 3), colors[i % 5]);
    for (let i = 0; i < 6; i++) R(ctx, x + 8 + i * 10, y + 30, 8, 10, colors[(i + 2) % 5]);
  } else if (kind === 'ramen') {
    for (let i = 0; i < 3; i++) {
      circle(ctx, x + 16 + i * 22, y + 20, 8, '#f2ead8');
      circle(ctx, x + 16 + i * 22, y + 20, 5, '#d88a3e');
    }
    // Steam wisps.
    ctx.strokeStyle = lit ? '#fff2cc' : '#e8e8e8';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 14 + i * 22, y + 10);
      ctx.quadraticCurveTo(x + 18 + i * 22, y + 4, x + 14 + i * 22, y + 1);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) ellipse(ctx, x + 14 + i * 20, y + 37, 6, 3, '#e8b8a0');
  } else {
    // grocery
    for (let i = 0; i < 5; i++) circle(ctx, x + 10 + i * 13, y + 18, 5, i % 2 ? '#e87a2e' : '#7ab84a');
    for (let i = 0; i < 4; i++) circle(ctx, x + 14 + i * 15, y + 36, 5, i % 2 ? '#5d8f45' : '#d8d24a');
  }
  void rand;
}

function drawBackground(mode: Mode): HTMLCanvasElement {
  const [c, ctx] = cv(W, H);
  const pal = PALETTES[mode];
  const rand = mulberry32(mode === 'day' ? 11 : mode === 'evening' ? 22 : 33);
  // Sky.
  vgrad(ctx, 0, 0, W, 160, pal.sky);
  if (mode === 'day') {
    circle(ctx, 392, 46, 26, pal.sunGlow);
    circle(ctx, 392, 46, 18, pal.sun);
    for (const [cx, cy, s] of [[90, 40, 1], [210, 66, 0.7], [320, 30, 0.8]] as const) {
      ellipse(ctx, cx, cy, 34 * s, 10 * s, 'rgba(255,255,255,0.85)');
      ellipse(ctx, cx + 18 * s, cy + 4, 22 * s, 8 * s, 'rgba(255,255,255,0.7)');
    }
  } else if (mode === 'evening') {
    circle(ctx, 120, 108, 30, pal.sunGlow);
    circle(ctx, 120, 108, 20, pal.sun);
    ellipse(ctx, 300, 52, 44, 9, 'rgba(255,180,140,0.5)');
    ellipse(ctx, 340, 70, 30, 7, 'rgba(255,160,120,0.4)');
  } else {
    circle(ctx, 392, 44, 22, pal.sunGlow);
    circle(ctx, 392, 44, 15, pal.sun);
    for (let i = 0; i < 40; i++) {
      R(ctx, rand() * W, rand() * 120, 1 + rand() * 2, 1 + rand() * 2, `rgba(255,255,255,${0.3 + rand() * 0.6})`);
    }
  }
  // Distant rooftops band.
  R(ctx, 0, 118, W, 42, pal.roofDark);
  for (let x = -10; x < W; x += 62) {
    const rh = 16 + rand() * 14;
    ctx.fillStyle = pal.roof;
    ctx.beginPath();
    ctx.moveTo(x, 118);
    ctx.lineTo(x + 31, 118 - rh);
    ctx.lineTo(x + 62, 118);
    ctx.closePath();
    ctx.fill();
    R(ctx, x + 6, 118 - rh + 4, 50, 3, 'rgba(0,0,0,0.3)');
  }
  R(ctx, 40, 84, 4, 34, pal.roofDark);
  R(ctx, 34, 80, 16, 4, pal.roofDark);
  R(ctx, 420, 92, 3, 26, pal.roofDark);
  R(ctx, 412, 88, 19, 3, pal.roofDark);
  // Power lines between pole tops (positions come from the map).
  const tops = streetData.objects
    .filter((o) => o.sprite === 'pole')
    .map((o) => ({ x: o.x, y: o.y - 160 + 14 }));
  ctx.strokeStyle = mode === 'night' ? '#0a0e18' : '#2e2620';
  ctx.lineWidth = 2;
  const wire = (a: { x: number; y: number }, b: { x: number; y: number }, sag: number): void => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2, Math.max(a.y, b.y) + sag, b.x, b.y);
    ctx.stroke();
  };
  const leftTops = tops.filter((t) => t.x < 240).sort((a, b) => a.y - b.y);
  const rightTops = tops.filter((t) => t.x >= 240);
  for (let i = 0; i + 1 < leftTops.length; i++) wire(leftTops[i], leftTops[i + 1], 16);
  if (leftTops.length && rightTops.length) wire(leftTops[0], rightTops[0], 22);
  if (rightTops.length) wire(rightTops[0], { x: W, y: rightTops[0].y + 30 }, 14);
  if (leftTops.length) wire(leftTops[0], { x: 0, y: leftTops[0].y + 26 }, 12);
  // Shopfronts.
  for (const shop of SHOPS) drawShop(ctx, shop, pal, mode, rand);
  // Lower side walls (houses below the shops).
  for (const side of ['left', 'right'] as const) {
    const x = side === 'left' ? 0 : 384;
    vgrad(ctx, x, 480, 96, 224, [[0, mode === 'night' ? '#3a3230' : '#c9b89a'], [1, mode === 'night' ? '#241f1e' : '#a08a6a']]);
    R(ctx, x + 12, 500, 44, 40, mode === 'night' ? '#2a2118' : '#6b5a44');
    R(ctx, x + 16, 504, 36, 32, pal.windowLit ? '#ffd98a' : '#b8c4c8');
    R(ctx, x + 16, 504, 36, 3, '#3a2e24');
    R(ctx, x + 16, 518, 36, 3, '#3a2e24');
    // Poster.
    R(ctx, side === 'left' ? x + 62 : x + 8, 560, 26, 36, '#e8e0cc');
    R(ctx, side === 'left' ? x + 65 : x + 11, 564, 20, 4, '#a83c2e');
    R(ctx, side === 'left' ? x + 65 : x + 11, 572, 20, 3, '#4a4a4a');
    R(ctx, side === 'left' ? x + 65 : x + 11, 579, 14, 3, '#4a4a4a');
    R(ctx, x, 480, 96, 3, 'rgba(0,0,0,0.3)');
  }
  // Sidewalks.
  for (const sx of [96, 352]) {
    R(ctx, sx, 150, 32, 554, pal.walk);
    for (let y = 150; y < 704; y += 32) R(ctx, sx, y, 32, 2, 'rgba(0,0,0,0.18)');
    speckle(ctx, sx, 150, 32, 554, ['rgba(0,0,0,0.12)', 'rgba(255,255,255,0.10)'], 60, rand);
  }
  R(ctx, 126, 150, 2, 554, pal.curb);
  R(ctx, 352, 150, 2, 554, pal.curb);
  // Road.
  R(ctx, 128, 150, 224, 554, pal.road);
  speckle(ctx, 128, 150, 224, 554, ['rgba(0,0,0,0.20)', 'rgba(255,255,255,0.06)'], 320, rand);
  // Center dashes.
  for (let y = 176; y < 620; y += 36) R(ctx, 236, y, 8, 18, pal.roadLine);
  // Crosswalk near the south entrance.
  for (let x = 140; x < 340; x += 26) R(ctx, x, 640, 16, 26, mode === 'night' ? '#8a8a82' : '#e8e4d8');
  // Manhole.
  circle(ctx, 300, 560, 12, '#2a2a2e');
  circle(ctx, 300, 560, 9, '#3a3a40');
  // Puddles reflect the sky.
  ellipse(ctx, 200, 500, 26, 8, mode === 'night' ? '#2c3a5e' : mode === 'evening' ? '#e88a6a' : '#9fc7e8');
  ellipse(ctx, 200, 498, 20, 4, 'rgba(255,255,255,0.35)');
  ellipse(ctx, 300, 420, 20, 6, mode === 'night' ? '#2c3a5e' : mode === 'evening' ? '#e88a6a' : '#9fc7e8');
  // Paper lanterns at the shop eaves.
  for (const [lx, ly] of [[100, 250], [380, 250], [100, 440], [380, 440]] as const) {
    R(ctx, lx - 1, ly - 26, 2, 10, '#2e2620');
    ellipse(ctx, lx, ly, 11, 13, '#d8402e');
    R(ctx, lx - 11, ly - 4, 22, 2, '#a82e20');
    R(ctx, lx - 11, ly + 3, 22, 2, '#a82e20');
    ellipse(ctx, lx, ly, 5, 6, pal.lanternGlow);
  }
  // Soft haze at the far end for depth.
  const haze = ctx.createLinearGradient(0, 150, 0, 220);
  haze.addColorStop(0, mode === 'night' ? 'rgba(20,28,48,0.55)' : 'rgba(255,255,255,0.28)');
  haze.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(96, 150, 288, 70);
  return c;
}

// ---- Sprites ----

interface PersonPalette {
  hair: string; skin: string; top: string; shirt: string; bottom: string; shoes: string;
  accent: string;
}

function drawPerson(walk: boolean, pal: PersonPalette, kind: 'player' | 'npc1' | 'npc2'): HTMLCanvasElement {
  const [c, ctx] = cv(48, 64);
  if (kind === 'npc1') {
    // Obaachan: grey bun, purple cardigan, long skirt.
    circle(ctx, 24, 6, 6, '#cfc8c0');
    R(ctx, 17, 6, 14, 9, '#cfc8c0');
    R(ctx, 18, 12, 12, 10, pal.skin);
    R(ctx, 20, 16, 2, 2, '#222');
    R(ctx, 26, 16, 2, 2, '#222');
    R(ctx, 13, 24, 22, 18, pal.top);
    R(ctx, 11, 25, 4, 14, pal.top);
    R(ctx, 33, 25, 4, 14, pal.top);
    R(ctx, 14, 40, 20, 18, pal.bottom);
    R(ctx, 15, 58, 8, 4, pal.shoes);
    R(ctx, 25, 58, 8, 4, pal.shoes);
    if (walk) { R(ctx, 13, 40, 22, 2, 'rgba(0,0,0,0.2)'); }
    return c;
  }
  // Head.
  R(ctx, 17, 4, 14, 8, pal.hair);
  R(ctx, 16, 8, 3, 8, pal.hair);
  R(ctx, 29, 8, 3, 8, pal.hair);
  R(ctx, 18, 11, 12, 10, pal.skin);
  R(ctx, 20, 15, 2, 2, '#222');
  R(ctx, 26, 15, 2, 2, '#222');
  if (kind === 'player') {
    R(ctx, 16, 9, 16, 3, '#f5f0e0');
    R(ctx, 23, 10, 2, 2, '#c03a2e');
  }
  // Torso.
  R(ctx, 13, 24, 22, 20, pal.top);
  R(ctx, 21, 24, 6, 8, pal.shirt);
  if (kind === 'npc2') R(ctx, 23, 25, 2, 10, '#c03a2e');
  // Arms.
  if (walk) {
    R(ctx, 11, 27, 4, 14, pal.top);
    R(ctx, 33, 23, 4, 16, pal.top);
  } else {
    R(ctx, 11, 25, 4, 16, pal.top);
    R(ctx, 33, 25, 4, 16, pal.top);
  }
  R(ctx, 11, 41, 4, 3, pal.skin);
  R(ctx, 33, 41, 4, 3, pal.skin);
  // Belt + legs.
  R(ctx, 13, 42, 22, 3, '#1a1a22');
  if (walk) {
    R(ctx, 13, 45, 7, 10, pal.bottom);
    R(ctx, 27, 47, 7, 10, pal.bottom);
    R(ctx, 11, 55, 9, 4, pal.shoes);
    R(ctx, 28, 57, 9, 4, pal.shoes);
  } else {
    R(ctx, 15, 45, 7, 12, pal.bottom);
    R(ctx, 26, 45, 7, 12, pal.bottom);
    R(ctx, 14, 57, 9, 4, pal.shoes);
    R(ctx, 25, 57, 9, 4, pal.shoes);
  }
  if (kind === 'npc2') {
    // Briefcase in the right hand.
    R(ctx, 37, 38, 10, 12, '#6b4a2f');
    R(ctx, 39, 36, 6, 3, '#4a3220');
  }
  return c;
}

function drawVending(body: string, dark: string): HTMLCanvasElement {
  const [c, ctx] = cv(40, 84);
  R(ctx, 0, 0, 40, 84, body);
  R(ctx, 2, 2, 36, 10, '#f2ead8');
  R(ctx, 2, 4, 36, 3, dark);
  R(ctx, 4, 16, 32, 40, '#20242c');
  const cans = ['#c03a2e', '#2e5f8a', '#e8a83e', '#4a7a3a', '#e8e8f2', '#7a5a8a'];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 5; i++) R(ctx, 6 + i * 6, 20 + row * 18, 4, 12, cans[(row * 5 + i) % 6]);
  }
  R(ctx, 4, 60, 32, 10, '#1c1e24');
  R(ctx, 8, 63, 10, 4, '#3a3d46');
  R(ctx, 24, 63, 8, 4, '#3a3d46');
  R(ctx, 2, 0, 2, 84, 'rgba(255,255,255,0.25)');
  R(ctx, 0, 74, 40, 10, 'rgba(0,0,0,0.25)');
  return c;
}

function drawPole(): HTMLCanvasElement {
  const [c, ctx] = cv(28, 160);
  R(ctx, 12, 0, 5, 160, '#6b5a4a');
  R(ctx, 15, 0, 2, 160, 'rgba(0,0,0,0.3)');
  R(ctx, 2, 12, 24, 4, '#5d4c3e');
  circle(ctx, 5, 10, 2, '#d8d2c0');
  circle(ctx, 23, 10, 2, '#d8d2c0');
  R(ctx, 17, 30, 9, 14, '#7a7d84');
  R(ctx, 17, 30, 9, 2, '#5d6066');
  R(ctx, 10, 60, 8, 12, '#e8e0cc');
  R(ctx, 12, 63, 4, 4, '#c03a2e');
  return c;
}

function drawBench(): HTMLCanvasElement {
  const [c, ctx] = cv(64, 36);
  R(ctx, 4, 2, 56, 4, '#8a6a48');
  R(ctx, 4, 9, 56, 4, '#7a5c3e');
  R(ctx, 2, 18, 60, 5, '#8a6a48');
  R(ctx, 2, 18, 60, 2, '#a8825a');
  R(ctx, 8, 24, 4, 12, '#3a3d46');
  R(ctx, 52, 24, 4, 12, '#3a3d46');
  return c;
}

function drawPlanter(): HTMLCanvasElement {
  const [c, ctx] = cv(32, 30);
  circle(ctx, 10, 7, 6, '#4a7a3a');
  circle(ctx, 20, 5, 6, '#5d8f45');
  circle(ctx, 15, 9, 5, '#6aa84f');
  circle(ctx, 8, 5, 2, '#e86a8a');
  circle(ctx, 20, 3, 2, '#f2d24a');
  circle(ctx, 25, 7, 2, '#f2f2f2');
  ctx.fillStyle = '#b5654a';
  ctx.beginPath();
  ctx.moveTo(6, 12);
  ctx.lineTo(26, 12);
  ctx.lineTo(23, 30);
  ctx.lineTo(9, 30);
  ctx.closePath();
  ctx.fill();
  R(ctx, 2, 10, 28, 5, '#9a4f38');
  return c;
}

function drawSignboard(): HTMLCanvasElement {
  const [c, ctx] = cv(32, 52);
  R(ctx, 4, 2, 24, 46, '#a8825a');
  R(ctx, 6, 4, 20, 42, '#e8dcc0');
  vtext(ctx, '夕市', 16, 10, 15, '#a83c2e');
  R(ctx, 6, 48, 3, 4, '#6b4a2f');
  R(ctx, 23, 48, 3, 4, '#6b4a2f');
  return c;
}

function drawCrates(): HTMLCanvasElement {
  const [c, ctx] = cv(36, 26);
  R(ctx, 2, 12, 32, 12, '#8a6a48');
  R(ctx, 2, 16, 32, 2, '#6b4a2f');
  R(ctx, 2, 20, 32, 2, '#6b4a2f');
  R(ctx, 8, 0, 20, 11, '#9a7a52');
  R(ctx, 8, 4, 20, 2, '#7a5c3e');
  circle(ctx, 13, 0, 3, '#7ab84a');
  circle(ctx, 20, 0, 3, '#e87a2e');
  circle(ctx, 26, 1, 3, '#7ab84a');
  return c;
}

function drawTorii(): HTMLCanvasElement {
  const [c, ctx] = cv(96, 88);
  R(ctx, 4, 8, 88, 8, '#1e1e24');
  R(ctx, 4, 16, 88, 5, '#d8402e');
  R(ctx, 10, 26, 76, 5, '#d8402e');
  R(ctx, 14, 20, 10, 68, '#d8402e');
  R(ctx, 72, 20, 10, 68, '#d8402e');
  R(ctx, 21, 20, 3, 68, '#f2604a');
  R(ctx, 79, 20, 3, 68, '#f2604a');
  R(ctx, 45, 31, 6, 10, '#d8402e');
  R(ctx, 42, 30, 12, 12, '#2a2a2a');
  circle(ctx, 48, 36, 3, '#d8a860');
  R(ctx, 12, 86, 14, 2, '#8a8a82');
  R(ctx, 70, 86, 14, 2, '#8a8a82');
  return c;
}

function drawStoneLantern(): HTMLCanvasElement {
  const [c, ctx] = cv(28, 46);
  R(ctx, 8, 40, 12, 4, '#8a8a82');
  R(ctx, 10, 32, 8, 8, '#9a9a92');
  R(ctx, 7, 20, 14, 12, '#8a8a82');
  R(ctx, 11, 23, 6, 6, '#ffd27a');
  ctx.fillStyle = '#6e6e66';
  ctx.beginPath();
  ctx.moveTo(4, 20);
  ctx.lineTo(14, 12);
  ctx.lineTo(24, 20);
  ctx.closePath();
  ctx.fill();
  R(ctx, 12, 8, 4, 4, '#8a8a82');
  return c;
}

function drawGlow(): HTMLCanvasElement {
  const [c, ctx] = cv(128, 128);
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,220,160,0.9)');
  g.addColorStop(0.5, 'rgba(255,200,120,0.35)');
  g.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return c;
}

function drawShadow(): HTMLCanvasElement {
  const [c, ctx] = cv(36, 18);
  const g = ctx.createRadialGradient(18, 9, 1, 18, 9, 17);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(18, 9, 17, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

const PLAYER_PAL: PersonPalette = {
  hair: '#1c1a1e', skin: '#f2c9a0', top: '#2b3a67', shirt: '#f2ead8',
  bottom: '#2a2a33', shoes: '#4a3226', accent: '#f5f0e0',
};
const NPC1_PAL: PersonPalette = {
  hair: '#cfc8c0', skin: '#ecc39a', top: '#7a5a8a', shirt: '#e8dcc8',
  bottom: '#5a4a6a', shoes: '#4a3a2a', accent: '#7a5a8a',
};
const NPC2_PAL: PersonPalette = {
  hair: '#1c1a1e', skin: '#f2c9a0', top: '#33363f', shirt: '#f2f2f2',
  bottom: '#2a2c33', shoes: '#2a2018', accent: '#c03a2e',
};

export function generateTextures(scene: Phaser.Scene): void {
  for (const mode of BG_KEYS) {
    scene.textures.addCanvas(mode, drawBackground(mode.replace('bg-', '') as Mode));
  }
  const painters: Record<string, () => HTMLCanvasElement> = {
    player: () => drawPerson(false, PLAYER_PAL, 'player'),
    playerWalk: () => drawPerson(true, PLAYER_PAL, 'player'),
    npc1: () => drawPerson(false, NPC1_PAL, 'npc1'),
    npc1Walk: () => drawPerson(true, NPC1_PAL, 'npc1'),
    npc2: () => drawPerson(false, NPC2_PAL, 'npc2'),
    npc2Walk: () => drawPerson(true, NPC2_PAL, 'npc2'),
    vending: () => drawVending('#c03a2e', '#7e2a20'),
    vending2: () => drawVending('#2e5f8a', '#1e4060'),
    pole: () => drawPole(),
    bench: () => drawBench(),
    planter: () => drawPlanter(),
    signboard: () => drawSignboard(),
    crates: () => drawCrates(),
    torii: () => drawTorii(),
    stoneLantern: () => drawStoneLantern(),
  };
  for (const key of SPRITE_KEYS) {
    scene.textures.addCanvas(key, painters[key]());
  }
  for (const key of EXTRA_KEYS) {
    scene.textures.addCanvas(key, key === 'glow' ? drawGlow() : drawShadow());
  }
  for (const key of [...BG_KEYS, ...SPRITE_KEYS, ...EXTRA_KEYS]) {
    if (scene.textures.exists(key)) scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}
