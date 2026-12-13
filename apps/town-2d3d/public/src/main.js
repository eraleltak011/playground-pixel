import Phaser from 'phaser';
import { ASSETS_V2 } from './assets-v2.js';

// ---- Shared town layout (single source of truth for 2D and 3D) ----
const W = 28;            // tiles
const H = 26;            // tiles (south rows: super sento + parking)
const TILE = 32;         // 2D pixels per tile
const VIEW_W = W * TILE; // 896
const VIEW_H = H * TILE; // 640
const T3 = 2;            // 3D world units per tile

// Roads: horizontal rows 9-10, vertical cols 13-14. Sidewalks flank them.
// Plaza: cols 16-20, rows 5-8. Park: cols 1-8, rows 13-18.
const PLAZA = { x: 16, y: 5, w: 5, h: 4 };
const PARK = { x: 1, y: 13, w: 8, h: 6 };
const POND = { x: 4.5, y: 16, rx: 2.2, ry: 1.35 };
const FOUNTAIN = { x: 18.5, y: 6.5 };
const TORII = { x: 10.5, y: 12.6 };

// x, y, w, h in tiles; height in 3D units; wall/roof colors; roof type; optional sign
const BUILDINGS = [
  // NW houses (gable roofs)
  { x: 1, y: 1, w: 3, h: 3, height: 3.2, wall: 0xf3e2c7, roof: 0xb5523c, type: 'gable', chimney: true, facade: 'facade-house-showa', roofTex: 'roof-tile' },
  { x: 5, y: 1, w: 3, h: 3, height: 3.8, wall: 0xe8eef2, roof: 0x3c5a78, type: 'gable', facade: 'facade-house-modern', roofTex: 'roof-slate' },
  { x: 9, y: 1, w: 3, h: 3, height: 3.4, wall: 0xf7ead9, roof: 0x7a4a2b, type: 'gable', facade: 'facade-house-heisei', roofTex: 'roof-slate' },
  { x: 1, y: 5, w: 3, h: 3, height: 5.4, wall: 0xeef0e2, roof: 0x5d7a3c, type: 'gable', facade: 'facade-apartment', roofTex: 'roof-slate' },
  { x: 5, y: 5, w: 3, h: 3, height: 3.2, wall: 0xf6e3e3, roof: 0x94505e, type: 'gable', facade: 'facade-house-shop', roofTex: 'roof-tile' },
  { x: 9, y: 5, w: 3, h: 3, height: 4.0, wall: 0xfdf6e3, roof: 0x2e7d6b, type: 'flat', sign: '本' },
  // NE offices + clock tower on the plaza
  { x: 16, y: 1, w: 4, h: 3, height: 10, wall: 0xcfd8e3, roof: 0x5a6b7d, type: 'flat' },
  { x: 21, y: 1, w: 3, h: 3, height: 13, wall: 0xe3d5c8, roof: 0x6b5a4a, type: 'flat' },
  { x: 25, y: 1, w: 2, h: 3, height: 16, wall: 0xb9c9d9, roof: 0x44586e, type: 'flat' },
  { x: 22, y: 5, w: 4, h: 3, height: 4.6, wall: 0xf2d8d8, roof: 0xa33e4f, type: 'flat', sign: 'カフェ' },
  { x: 20, y: 5, w: 1, h: 1, height: 11, wall: 0xe8ddc9, roof: 0x37506b, type: 'pyramid', clock: true },
  // SE shopping street
  { x: 16, y: 12, w: 3, h: 3, height: 4.2, wall: 0xffe9b8, roof: 0xc96f2e, type: 'flat', sign: 'パン' },
  { x: 20, y: 12, w: 3, h: 3, height: 4.8, wall: 0xd9ecd2, roof: 0x4a7d4f, type: 'flat', sign: '花' },
  { x: 24, y: 12, w: 3, h: 3, height: 4.2, wall: 0xf6d7e8, roof: 0x96517c, type: 'flat', sign: '雑貨' },
  { x: 16, y: 16, w: 4, h: 3, height: 6.4, wall: 0xe8e0f2, roof: 0x5f5391, type: 'flat' },
  { x: 21, y: 16, w: 3, h: 3, height: 4.0, wall: 0xfdeed3, roof: 0xb5793c, type: 'gable', sign: '菓子' },
  { x: 25, y: 16, w: 2, h: 3, height: 7.6, wall: 0xd3e6ea, roof: 0x3e6b7a, type: 'flat' },
  // Shrine hall south-center
  { x: 10, y: 14, w: 2, h: 3, height: 3.8, wall: 0xf5efe4, roof: 0x8c3b2e, type: 'pyramid' },
  // Super sento (enterable) + its south entrance
  { x: 2, y: 21, w: 9, h: 4, height: 5.4, wall: 0xf3e6d0, roof: 0x37506b, type: 'flat', sign: '湯', sento: true },
];
const SENTO_DOOR = { x: 6.5, y: 25, halfWidth: 0.6, recess: 0.8 }; // south entrance
function inSentoDoorway(x, y) {
  const { x: center, y: front, halfWidth, recess } = SENTO_DOOR;
  return x > center - halfWidth && x < center + halfWidth && y > front - recess;
}

const TREES = [
  [2, 14], [7, 14], [2, 18], [7, 18], [5.6, 13.6], [1.6, 16], [7.6, 16.2],
  [16.6, 5.6], [16.6, 7.6], [20.4, 7.6],
  [2.5, 8.5], [6.5, 8.5], [10.5, 8.5], [23.5, 8.5], [26.5, 8.5],
  [2.5, 11.5], [6.5, 11.5], [10.5, 11.5], [17.5, 11.5], [21.5, 11.5], [25.5, 11.5],
  [4.5, 4.5], [8.5, 4.5], [12.5, 2.5], [12.5, 6.5],
  [1.5, 25.5], [11.5, 25.5], [26.5, 25.5], [26.5, 20.5], [16.5, 20.5],
];

const LAMPS = [
  [4.5, 8.5], [8.5, 11.5], [12.5, 8.5], [15.5, 11.5],
  [19.5, 8.5], [24.5, 11.5], [12.5, 4.5], [15.5, 6.5], [11.5, 20.5], [16.5, 25.5],
];

const BENCHES = [
  [17.2, 5.6, 0], [19.8, 7.5, 1], [2.2, 15.4, 0], [6.8, 15.4, 0], [17.5, 12.4, 0],
];

const HEDGES = [ // x, y, w, h in tiles
  [1, 18.72, 8, 0.28], [16, 4.78, 5, 0.22], [9.72, 13, 0.28, 6],
];

// Batch-3 props: [key, tileX, tileY, scale2d, billboardW, billboardH]
const PROPS = [
  ['vending', 15.6, 11.6, 0.8, 1.1, 1.65], ['vending', 23.6, 15.6, 0.8, 1.1, 1.65],
  ['bicycle', 17.2, 11.6, 0.85, 1.3, 0.87], ['bicycle', 3.2, 12.6, 0.85, 1.3, 0.87],
  ['utility-pole', 12.5, 11.5, 0.62, 1.2, 3.6], ['utility-pole', 15.5, 8.5, 0.62, 1.2, 3.6],
  ['utility-pole', 0.7, 8.5, 0.62, 1.2, 3.6], ['utility-pole', 27.3, 11.5, 0.62, 1.2, 3.6],
  ['planter', 16.4, 8.6, 0.85, 0.9, 0.9], ['planter', 20.6, 8.6, 0.85, 0.9, 0.9],
  ['planter', 18.5, 15.6, 0.85, 0.9, 0.9],
  ['trash-bin', 16.4, 5.4, 0.8, 0.7, 0.93], ['trash-bin', 12.6, 11.6, 0.8, 0.7, 0.93],
  ['ac-unit', 4.3, 3.6, 0.85, 1.1, 0.88], ['ac-unit', 8.3, 7.6, 0.85, 1.1, 0.88],
  ['ac-unit', 23.3, 14.6, 0.85, 1.1, 0.88],
  ['nobori', 16.3, 15.3, 0.62, 0.8, 2.1], ['nobori', 22.3, 8.4, 0.62, 0.8, 2.1],
  ['garden-stone', 8.3, 4.4, 0.55, 1.3, 1.1], ['garden-stone', 4.3, 8.4, 0.55, 1.3, 1.1],
];
const MANHOLES = [[6.5, 9.5], [20.5, 10.5], [13.5, 5.5], [14.5, 16.5]];

const FLOWERS = [
  [16.7, 6.6], [20.3, 6.4], [3.2, 13.7], [6.4, 18.3], [12.5, 12.5], [15.5, 12.5],
];

// Cars drive loops on the roads. Lane offsets keep them on the correct side.
const CARS = [
  { color: 0xd64545, path: 'h', lane: 9.5, pos: 3, speed: 3.4, dir: 1 },
  { color: 0x9fc3e0, path: 'h', lane: 10.5, pos: 22, speed: 2.6, dir: -1, truck: true },
  { color: 0xf2b544, path: 'v', lane: 13.5, pos: 16, speed: 2.8, dir: -1 },
  { color: 0x7fb069, path: 'v', lane: 14.5, pos: 4, speed: 3.2, dir: 1 },
];

// NPCs stroll between waypoints (tile coords).
const NPCS = [
  { jacket: '#c94f6d', hair: '#2b2b2b', speed: 0.85, wp: [[17.3, 7.6], [19.7, 5.7], [19.7, 7.6], [17.3, 5.7]] },
  { jacket: '#5b7fb8', hair: '#6b4a2f', speed: 0.75, wp: [[2.2, 15.5], [7.6, 15.5], [7.6, 17.6], [2.2, 17.6]] },
  { jacket: '#e0a458', hair: '#3a3a3a', speed: 0.95, wp: [[16.6, 15.5], [26.4, 15.5], [26.4, 11.5], [16.6, 11.5]] },
  { jacket: '#7a9e7e', hair: '#8c8c8c', speed: 0.7, wp: [[2.5, 11.5], [12.5, 11.5], [12.5, 8.5], [2.5, 8.5]] },
  { jacket: '#e0a458', hair: '#6b4a2f', speed: 0.8, wp: [[15.5, 6.5], [15.5, 2.5], [12.5, 2.5], [12.5, 8.5]] },
  // sento regular: home -> sidewalk -> sento entrance, lingers, walks back
  { jacket: '#8c6bb8', hair: '#d8d8d8', speed: 0.62, wp: [[12.5, 8.5], [12.5, 20.5], [11.5, 25.5], [6.5, 25.5], [11.5, 25.5], [12.5, 20.5]] },
  // delivery rounds around the shopping street
  { jacket: '#3a7bd5', hair: '#222222', speed: 1.05, wp: [[15.5, 11.5], [17.5, 15.5], [21.5, 15.5], [25.5, 15.5], [25.5, 11.5]] },
];

// tile coords -> 3D world coords (town centered on origin)
const wx = (tx) => (tx - W / 2) * T3;
const wz = (ty) => (ty - H / 2) * T3;

function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Ground plan: one canvas used as the 2D map and the 3D ground texture ----
function makeGroundCanvas(tiles = {}) {
  const c = document.createElement('canvas');
  c.width = VIEW_W; c.height = VIEW_H;
  const g = c.getContext('2d');
  const rnd = mulberry32(20261212);
  const px = (tx, ty, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(tx * TILE, ty * TILE, w * TILE, h * TILE);
  };

  const pat = (key, fallback) => tiles[key] ? g.createPattern(tiles[key], 'repeat') : fallback;
  const fill = (tx, ty, w, h, style) => {
    g.fillStyle = style;
    g.fillRect(tx * TILE, ty * TILE, w * TILE, h * TILE);
  };

  fill(0, 0, W, H, pat('grass', '#76bc5a'));
  if (!tiles.grass) {
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,60,0,0.06)';
      g.fillRect(rnd() * VIEW_W, rnd() * VIEW_H, 3, 3);
    }
  }

  fill(PARK.x, PARK.y, PARK.w, PARK.h, pat('grass', '#5da84c'));
  px(PARK.x, PARK.y, PARK.w, PARK.h, 'rgba(0,90,0,0.13)');
  fill(PARK.x, 15, PARK.w, 1, pat('path', '#e6d7b8'));
  fill(4, PARK.y, 1, PARK.h, pat('path', '#e6d7b8'));
  g.fillStyle = '#8fd0ee';
  g.beginPath(); g.ellipse(POND.x * TILE, POND.y * TILE, POND.rx * TILE + 4, POND.ry * TILE + 4, 0, 0, Math.PI * 2); g.fill();
  g.save();
  g.beginPath(); g.ellipse(POND.x * TILE, POND.y * TILE, POND.rx * TILE, POND.ry * TILE, 0, 0, Math.PI * 2);
  g.clip();
  fill(POND.x - POND.rx, POND.y - POND.ry, POND.rx * 2, POND.ry * 2, pat('water', '#4aa3d8'));
  g.restore();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath(); g.ellipse((POND.x - 0.7) * TILE, (POND.y - 0.4) * TILE, 26, 9, -0.4, 0, Math.PI * 2); g.fill();

  fill(PLAZA.x, PLAZA.y, PLAZA.w, PLAZA.h, pat('plaza', '#e0d0ae'));

  for (const b of BUILDINGS) px(b.x, b.y, b.w, b.h, '#d8cfc0');

  fill(0, 8, W, 1, pat('sidewalk', '#cfc8bd')); fill(0, 11, W, 1, pat('sidewalk', '#cfc8bd'));
  fill(12, 0, 1, H, pat('sidewalk', '#cfc8bd')); fill(15, 0, 1, H, pat('sidewalk', '#cfc8bd'));

  fill(0, 9, W, 2, pat('road', '#4a4a52'));
  fill(13, 0, 2, H, pat('road', '#4a4a52'));
  g.fillStyle = '#f7d154';
  for (let x = 0; x < W; x++) if (x < 12 || x > 15) g.fillRect(x * TILE + 6, 10 * TILE - 2, 20, 4);
  for (let y = 0; y < H; y++) if (y < 8 || y > 11) g.fillRect(14 * TILE - 2, y * TILE + 6, 4, 20);
  // super sento approach + parking lot (south)
  fill(2, 25, 9, 1, pat('path', '#e6d7b8'));
  fill(17, 21, 9, 4, pat('road', '#55555e'));
  g.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i <= 6; i++) g.fillRect((17 + i * 1.5) * TILE - 2, 21.2 * TILE, 4, 1.5 * TILE);
  for (let i = 0; i <= 6; i++) g.fillRect((17 + i * 1.5) * TILE - 2, 23.3 * TILE, 4, 1.5 * TILE);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    g.fillRect(12.15 * TILE, (9.15 + i * 0.45) * TILE, 0.7 * TILE, 0.24 * TILE);
    g.fillRect(15.15 * TILE, (9.15 + i * 0.45) * TILE, 0.7 * TILE, 0.24 * TILE);
    g.fillRect((13.15 + i * 0.45) * TILE, 8.15 * TILE, 0.24 * TILE, 0.7 * TILE);
    g.fillRect((13.15 + i * 0.45) * TILE, 11.15 * TILE, 0.24 * TILE, 0.7 * TILE);
  }
  return c;
}

function makeWallCanvas() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, 62, 64, 2);
  for (let r = 0; r < 2; r++) for (let col = 0; col < 3; col++) {
    const x = 7 + col * 20, y = 8 + r * 30;
    g.fillStyle = '#2c3e50'; g.fillRect(x, y, 13, 18);
    g.fillStyle = 'rgba(160,210,240,0.75)'; g.fillRect(x + 2, y + 2, 9, 6);
    g.fillStyle = '#ffffff'; g.fillRect(x, y + 18, 13, 2);
  }
  return c;
}

function makeClockCanvas() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 64, 128);
  g.fillStyle = '#2c3e50'; g.fillRect(24, 84, 16, 44);
  g.beginPath(); g.arc(32, 34, 24, 0, Math.PI * 2);
  g.fillStyle = '#fdfaf0'; g.fill();
  g.lineWidth = 4; g.strokeStyle = '#37506b'; g.stroke();
  g.strokeStyle = '#26313d'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(32, 34); g.lineTo(32, 18); g.stroke();
  g.beginPath(); g.moveTo(32, 34); g.lineTo(44, 40); g.stroke();
  return c;
}

function makeCharCanvas(jacket, hair) {
  const c = document.createElement('canvas');
  c.width = 24; c.height = 36;
  const g = c.getContext('2d');
  const r = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  r(7, 26, 4, 9, '#33415c'); r(13, 26, 4, 9, '#33415c');
  r(6, 34, 6, 2, '#22262e'); r(12, 34, 6, 2, '#22262e');
  r(5, 14, 14, 13, jacket);
  r(10, 14, 4, 13, '#f4f1e6');
  r(2, 15, 3, 10, jacket); r(19, 15, 3, 10, jacket);
  r(2, 25, 3, 3, '#f2c49b'); r(19, 25, 3, 3, '#f2c49b');
  r(6, 3, 12, 11, '#f2c49b');
  r(5, 0, 14, 6, hair);
  r(5, 5, 2, 6, hair); r(17, 5, 2, 6, hair);
  r(9, 8, 2, 3, '#26313d'); r(14, 8, 2, 3, '#26313d');
  return c;
}

function makeSkyCanvas() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#5fb2e8');
  grad.addColorStop(0.45, '#9fd4f0');
  grad.addColorStop(0.75, '#d8f0fa');
  grad.addColorStop(1, '#eef8fc');
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
  const rnd = mulberry32(99);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 1024, y = 40 + rnd() * 200, s = 30 + rnd() * 70;
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [dx, dy, r] of [[0, 0, 0.5], [-0.55, 0.12, 0.36], [0.55, 0.12, 0.38], [0.15, -0.22, 0.34]]) {
      g.beginPath(); g.ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.55, 0, 0, Math.PI * 2); g.fill();
    }
  }
  const sun = g.createRadialGradient(790, 105, 8, 790, 105, 150);
  sun.addColorStop(0, 'rgba(255,246,200,0.95)');
  sun.addColorStop(0.25, 'rgba(255,240,180,0.45)');
  sun.addColorStop(1, 'rgba(255,240,180,0)');
  g.fillStyle = sun; g.fillRect(600, 0, 400, 300);
  return c;
}

function makeSignCanvas(text, bg) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 48;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 48);
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4;
  g.strokeRect(4, 4, 120, 40);
  g.fillStyle = '#ffffff';
  g.font = 'bold 28px sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 64, 26);
  return c;
}

function makeSoftCanvas(inner, outer) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  return c;
}

function makeCarCanvas(colorCss) {
  const c = document.createElement('canvas');
  c.width = 30; c.height = 52; // pointing up
  const g = c.getContext('2d');
  const r = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  r(2, 6, 5, 10, '#22262e'); r(23, 6, 5, 10, '#22262e');
  r(2, 36, 5, 10, '#22262e'); r(23, 36, 5, 10, '#22262e');
  r(4, 2, 22, 48, colorCss);
  r(6, 12, 18, 10, '#2c3e50');   // windshield
  r(6, 24, 18, 14, 'rgba(255,255,255,0.28)'); // roof
  r(6, 40, 18, 6, '#2c3e50');    // rear window
  r(5, 2, 5, 3, '#fff3c4'); r(20, 2, 5, 3, '#fff3c4');
  return c;
}

class TownScene extends Phaser.Scene {
  constructor() { super('town'); }

  preload() {
    // Pixel-art assets (public/assets/, added in PR #16). Every use below
    // falls back to the procedural canvas version if a file is missing.
    const sheet = { frameWidth: 24, frameHeight: 36 };
    this.load.spritesheet('char-walk', 'assets/char-walk.png', sheet);
    this.load.spritesheet('npc1-walk', 'assets/npc1-walk.png', sheet);
    this.load.spritesheet('npc2-walk', 'assets/npc2-walk.png', sheet);
    this.load.spritesheet('npc3-walk', 'assets/npc3-walk.png', sheet);
    this.load.image('tree', 'assets/tree.png');
    this.load.image('tree-pink', 'assets/tree-pink.png');
    this.load.image('car', 'assets/car.png');
    this.load.image('wall-tex', 'assets/wall.png');
    this.load.image('roof-tex', 'assets/roof.png');
    this.load.image('sign-cafe', 'assets/sign-cafe.png');
    this.load.image('sign-bakery', 'assets/sign-bakery.png');
    this.load.image('sign-flower', 'assets/sign-flower.png');
    this.load.image('sign-book', 'assets/sign-book.png');
    // Batch 2 (PR #18): ground tiles, props, more residents, truck, sky.
    const sheet2 = { frameWidth: 24, frameHeight: 36 };
    this.load.spritesheet('npc4-walk', 'assets/npc4-walk.png', sheet2);
    this.load.spritesheet('npc5-walk', 'assets/npc5-walk.png', sheet2);
    for (const key of ['tile-grass', 'tile-road', 'tile-sidewalk', 'tile-plaza',
      'tile-path', 'tile-water', 'fountain', 'torii', 'lamp', 'bench',
      'sign-zakka', 'sign-kashi', 'truck']) {
      this.load.image(key, 'assets/' + key + '.png');
    }
    this.load.image('sky-tex', 'assets/sky.png');
    // Batch 3 (PR #21): shop facades + street props.
    for (const key of ['facade-cafe', 'facade-bakery', 'facade-flower', 'facade-book',
      'facade-zakka', 'facade-kashi', 'facade-house', 'facade-shrine',
      'vending', 'bicycle', 'utility-pole', 'planter', 'trash-bin',
      'manhole', 'ac-unit', 'nobori', 'garden-stone']) {
      this.load.image(key, 'assets/' + key + '.png');
    }
    // Batch 4 (PR #24): super sento exterior + interior.
    for (const key of ['facade-sento', 'sign-sento', 'tile-wood-floor', 'tile-tatami',
      'tile-bath-tile', 'tile-stone-floor', 'getabako', 'ticket-machine',
      'noren-men', 'noren-women', 'locker', 'bath-tub', 'sauna-door',
      'massage-chair', 'manga-shelf', 'vending-drink']) {
      this.load.image(key, 'assets/' + key + '.png');
    }
    // Batch 6: AI-generated V2 shop facades + ground tiles (embedded).
    for (const [key, uri] of Object.entries(ASSETS_V2)) this.load.image(key, uri);
    // Batch 5 (PR #26): Pixel V2 house facades + roofs.
    for (const key of ['facade-house-showa', 'facade-apartment', 'facade-house-modern',
      'facade-house-shop', 'facade-house-heisei', 'roof-tile', 'roof-slate',
      'laundry-pole', 'carport', 'garden-stone']) {
      this.load.image(key, 'assets/' + key + '.png');
    }
  }

  create() {
    const tileImgs = {};
    for (const name of ['grass', 'road', 'sidewalk', 'plaza', 'path', 'water']) {
      const key = this.textures.exists('tile-' + name + '-v2')
        ? 'tile-' + name + '-v2' : 'tile-' + name;
      if (this.textures.exists(key)) {
        tileImgs[name] = this.textures.get(key).getSourceImage();
      }
    }
    this.textures.addCanvas('ground', makeGroundCanvas(tileImgs));
    this.textures.addCanvas('wall', makeWallCanvas());
    this.textures.addCanvas('clock', makeClockCanvas());
    this.textures.addCanvas('sky', makeSkyCanvas());
    this.textures.addCanvas('char', makeCharCanvas('#1f8a8a', '#4a3226'));
    this.textures.addCanvas('soft', makeSoftCanvas('rgba(255,255,255,1)', 'rgba(255,255,255,0)'));
    this.textures.addCanvas('smoke', makeSoftCanvas('rgba(240,240,240,0.85)', 'rgba(240,240,240,0)'));
    const white = document.createElement('canvas');
    white.width = 4; white.height = 4;
    const wg = white.getContext('2d');
    wg.fillStyle = '#ffffff'; wg.fillRect(0, 0, 4, 4);
    this.textures.addCanvas('white', white);
    const signColors = ['#2e7d6b', '#a33e4f', '#c96f2e', '#4a7d4f', '#96517c', '#b5793c'];
    const signAssets = { 'カフェ': 'sign-cafe', 'パン': 'sign-bakery', '花': 'sign-flower', '本': 'sign-book', '雑貨': 'sign-zakka', '菓子': 'sign-kashi', '湯': 'sign-sento' };
    const facadeAssets = {
      'カフェ': 'facade-cafe-v2', 'パン': 'facade-bakery-v2', '花': 'facade-flower-v2',
      '本': 'facade-book-v2', '雑貨': 'facade-zakka-v2', '菓子': 'facade-kashi-v2', '湯': 'facade-sento',
    };
    this.facadeKeys = BUILDINGS.map((b) => {
      const key = b.facade ? b.facade
        : b.sign ? facadeAssets[b.sign]
        : b.type === 'gable' ? 'facade-house'
        : (b.x === 10 && b.y === 14) ? 'facade-shrine' : null;
      return key && this.textures.exists(key) ? key : null;
    });
    this.signKeys = BUILDINGS.map((b, i) => {
      if (!b.sign) return null;
      const asset = signAssets[b.sign];
      if (asset && this.textures.exists(asset)) return asset;
      this.textures.addCanvas('sign' + i, makeSignCanvas(b.sign, signColors[i % signColors.length]));
      return 'sign' + i;
    });

    // Walk cycles: rows are down / left / right / up, 4 frames each.
    this.walkSheets = ['char-walk', 'npc1-walk', 'npc2-walk', 'npc3-walk', 'npc4-walk', 'npc5-walk'];
    // plaza, park (elderly), shopping street (shopkeeper), sidewalk, north sidewalk
    this.npcSheets = ['npc1-walk', 'npc5-walk', 'npc4-walk', 'npc2-walk', 'npc3-walk'];
    this.hasSprites = this.textures.exists('char-walk');
    if (this.hasSprites) {
      for (const sheetKey of this.walkSheets) {
        if (!this.textures.exists(sheetKey)) continue;
        ['down', 'left', 'right', 'up'].forEach((dir, row) => {
          this.anims.create({
            key: sheetKey + '-' + dir,
            frames: this.anims.generateFrameNumbers(sheetKey, { start: row * 4, end: row * 4 + 3 }),
            frameRate: 8, repeat: -1,
          });
        });
      }
    }
    // Cherry trees in the park (every other) and on the plaza.
    this.sakura = new Set(TREES.map(([tx, ty], i) => i)
      .filter((i) => {
        const [tx, ty] = TREES[i];
        return (ty > 12 && tx < 9 && i % 2 === 0) || (tx > 16 && tx < 21 && ty < 8);
      }));
    CARS.forEach((car, i) => {
      const css = '#' + car.color.toString(16).padStart(6, '0');
      this.textures.addCanvas('car' + i, makeCarCanvas(css));
    });
    NPCS.forEach((npc, i) => this.textures.addCanvas('npc' + i, makeCharCanvas(npc.jacket, npc.hair)));

    this.charPos = { x: parseFloat(new URLSearchParams(location.search).get('x')) || FOUNTAIN.x, y: parseFloat(new URLSearchParams(location.search).get('y')) || FOUNTAIN.y + 1.6 };
    this.moveTarget = null;
    this.cars = CARS.map((c) => ({ ...c }));
    this.npcs = NPCS.map((n, i) => ({ ...n, x: n.wp[0][0], y: n.wp[0][1], next: 1, wait: i * 0.7, dir: 'down' }));

    this.area = 'town';
    this.build2D();
    this.buildSento2D();
    this.build3D();
    this.buildSento3D();
    this.bindInput();

    // day/night cycle: 1 game hour per 20 real seconds
    const params = new URLSearchParams(location.search);
    this.timeOfDay = parseFloat(params.get('time') || '10');
    this.nightOverlay = this.add.rectangle(VIEW_W/2, VIEW_H/2, VIEW_W, VIEW_H, 0x141e46, 0).setScrollFactor(0)
      .setOrigin(0, 0).setDepth(9000);
    this.lampGlows = LAMPS.map(([lx, ly]) => {
      const glow = this.add.image(lx * TILE, (ly - 0.55) * TILE, 'soft')
        .setScale(3.2).setTint(0xffd98a).setAlpha(0).setDepth(9100);
      return glow;
    });
    if (params.get('area') === 'sento') this.enterSento();
    this.camMode = params.get('cam') === 'full' ? 'full' : 'walk';
    this.cameras.main.setBounds(0, 0, VIEW_W, VIEW_H);
    this.applyCamera();
    this.setView(params.get('view') === '3d' ? '3d' : '2d');
  }

  build2D() {
    this.layer2d = this.add.container(0, 0);
    this.sortables = []; // { obj, y } — drawn back-to-front by ground Y
    const ground = this.add.image(0, 0, 'ground').setOrigin(0, 0);
    ground.depth = -1000;
    this.layer2d.add(ground);

    const g = this.add.graphics();
    g.depth = -500;
    this.layer2d.add(g);
    const shade = (color, f) => {
      const c = Phaser.Display.Color.IntegerToColor(color);
      return Phaser.Display.Color.GetColor(
        Math.min(255, c.red * f), Math.min(255, c.green * f), Math.min(255, c.blue * f));
    };

    // hedges + flower beds
    for (const [hx, hy, hw, hh] of HEDGES) {
      g.fillStyle(0x2e6b34, 1);
      g.fillRoundedRect(hx * TILE, hy * TILE, hw * TILE, hh * TILE, 5);
      g.fillStyle(0x43a047, 1);
      g.fillRoundedRect(hx * TILE, hy * TILE, hw * TILE, hh * TILE * 0.55, 5);
    }
    const flowerCols = [0xf48fb1, 0xffd54f, 0xffffff, 0xba68c8];
    const frnd = mulberry32(31);
    for (const [fx, fy] of FLOWERS) {
      g.fillStyle(0x3e7d44, 1);
      g.fillEllipse(fx * TILE, fy * TILE, 40, 22);
      for (let i = 0; i < 9; i++) {
        g.fillStyle(flowerCols[Math.floor(frnd() * 4)], 1);
        g.fillCircle(fx * TILE + (frnd() - 0.5) * 32, fy * TILE + (frnd() - 0.5) * 14, 3);
      }
    }
    // benches
    for (const [bx, by, rot] of BENCHES) {
      if (this.textures.exists('bench')) {
        const img = this.add.image(bx * TILE, by * TILE, 'bench').setScale(0.85);
        if (rot) img.setRotation(Math.PI / 2);
        img.depth = by * TILE;
        this.layer2d.add(img);
      } else {
        g.fillStyle(0x8d6e63, 1);
        if (rot) g.fillRect(bx * TILE - 4, by * TILE - 14, 8, 28);
        else g.fillRect(bx * TILE - 14, by * TILE - 4, 28, 8);
      }
    }

    // torii
    if (this.textures.exists('torii')) {
      const img = this.add.image(TORII.x * TILE, (TORII.y + 0.55) * TILE, 'torii')
        .setOrigin(0.5, 0.92).setScale(0.72);
      img.depth = (TORII.y + 0.55) * TILE;
      this.layer2d.add(img);
    } else {
      g.fillStyle(0xc73e2c, 1);
      g.fillRect((TORII.x - 0.85) * TILE, (TORII.y - 0.12) * TILE, 1.7 * TILE, 7);
      g.fillRect((TORII.x - 0.62) * TILE, (TORII.y + 0.28) * TILE, 1.24 * TILE, 5);
    }

    BUILDINGS.forEach((b, i) => {
      const x = b.x * TILE, y = b.y * TILE, w = b.w * TILE, h = b.h * TILE;
      const hasFacade = !!this.facadeKeys[i];
      const roofH = hasFacade ? h * 0.46 : h - 4;
      g.fillStyle(0x000000, 0.22);
      g.fillEllipse(x + w / 2 + 4, y + h + 4, w * 1.04, 16);
      g.fillStyle(b.wall, 1);
      g.fillRect(x, y + h - 8, w, 8);
      g.fillStyle(0x2c3e50, 0.85);
      for (let k = 0; k < b.w * 2; k++) g.fillRect(x + 6 + k * 15, y + h - 6, 7, 5);
      g.fillStyle(b.roof, 1);
      g.fillRect(x - 2, y - 2, w + 4, roofH);
      g.fillStyle(shade(b.roof, 1.18), 1);
      g.fillRect(x + 4, y + 3, w - 8, Math.max(4, roofH - 10));
      // roof tile lines
      g.lineStyle(1, shade(b.roof, 0.85), 0.55);
      for (let ly = y + 10; ly < y + roofH - 4; ly += 9) {
        g.beginPath(); g.moveTo(x + 2, ly); g.lineTo(x + w - 2, ly); g.strokePath();
      }
      if (b.type === 'gable') {
        g.lineStyle(3, shade(b.roof, 0.7), 1);
        g.beginPath(); g.moveTo(x + 2, y + roofH / 2); g.lineTo(x + w - 2, y + roofH / 2); g.strokePath();
      } else if (b.type === 'pyramid') {
        g.lineStyle(2, shade(b.roof, 0.72), 1);
        g.beginPath();
        g.moveTo(x - 2, y - 2); g.lineTo(x + w / 2, y + (h - 6) / 2);
        g.lineTo(x + w + 2, y - 2);
        g.moveTo(x - 2, y + h - 6); g.lineTo(x + w / 2, y + (h - 6) / 2);
        g.lineTo(x + w + 2, y + h - 6);
        g.strokePath();
        g.fillStyle(shade(b.roof, 1.3), 1);
        g.fillRect(x + w / 2 - 3, y + (h - 6) / 2 - 3, 6, 6);
      } else {
        g.fillStyle(shade(b.roof, 0.8), 1);
        g.fillRect(x + w * 0.62, y + h * 0.2, 14, 10);
      }
      if (b.chimney) {
        g.fillStyle(0x9e6b5a, 1);
        g.fillRect(x + w * 0.72, y + h * 0.3, 9, 9);
      }
      if (b.clock) {
        g.fillStyle(0xfdfaf0, 1);
        g.fillCircle(x + w / 2, y + h / 2 - 2, 9);
        g.lineStyle(2, 0x37506b, 1);
        g.strokeCircle(x + w / 2, y + h / 2 - 2, 9);
      }
      const facadeKey = this.facadeKeys[i];
      if (facadeKey) {
        const fw = b.sento ? Math.min(w, 190) : w;
        const fh = b.sento ? fw * 0.42 : fw * 0.60;
        const facade = this.add.image(x + w / 2, y + h + 2, facadeKey)
          .setOrigin(0.5, 1).setDisplaySize(fw, fh);
        facade.depth = y + h;
        this.layer2d.add(facade);
      }
      if (b.sign && !facadeKey?.endsWith('-v2')) {
        if (!facadeKey) {
          // striped awning on the south face
          for (let s = 0; s < 8; s++) {
            g.fillStyle(s % 2 ? 0xffffff : b.roof, 1);
            g.fillRect(x + 4 + s * ((w - 8) / 8), y + h - 2, (w - 8) / 8, 9);
          }
        }
        const signY = y + h + (facadeKey ? 14 : 16);
        const sign = this.add.image(x + w / 2, signY, this.signKeys[i]).setScale(0.42);
        sign.depth = signY;
        this.layer2d.add(sign);
      }
    });

    // fountain
    if (this.textures.exists('fountain')) {
      const img = this.add.image(FOUNTAIN.x * TILE, FOUNTAIN.y * TILE, 'fountain').setScale(0.66);
      img.depth = FOUNTAIN.y * TILE;
      this.layer2d.add(img);
    } else {
      g.fillStyle(0x9aa5ad, 1);
      g.fillCircle(FOUNTAIN.x * TILE, FOUNTAIN.y * TILE, 26);
      g.fillStyle(0x4aa3d8, 1);
      g.fillCircle(FOUNTAIN.x * TILE, FOUNTAIN.y * TILE, 20);
      g.fillStyle(0xbfe6f7, 1);
      g.fillCircle(FOUNTAIN.x * TILE, FOUNTAIN.y * TILE, 7);
    }

    // pond sparkles
    this.sparkles = [];
    for (let i = 0; i < 6; i++) {
      const s = this.add.image(
        (POND.x + (frnd() - 0.5) * 3) * TILE, (POND.y + (frnd() - 0.5) * 1.6) * TILE, 'soft')
        .setScale(0.35).setAlpha(0.2);
      s.depth = -400;
      this.layer2d.add(s);
      this.sparkles.push(s);
      this.tweens.add({
        targets: s, alpha: 0.85, scale: 0.55,
        duration: 900 + frnd() * 900, yoyo: true, repeat: -1, delay: frnd() * 1200,
      });
    }

    // trees (pixel-art sprites when available, procedural crowns otherwise)
    const rnd = mulberry32(777);
    TREES.forEach(([tx, ty], i) => {
      const x = tx * TILE, y = ty * TILE;
      g.fillStyle(0x000000, 0.18);
      g.fillEllipse(x + 4, y + 6, 30, 16);
      if (this.textures.exists('tree')) {
        const key = this.sakura.has(i) && this.textures.exists('tree-pink') ? 'tree-pink' : 'tree';
        const img = this.add.image(x, y + 14, key).setOrigin(0.5, 0.92).setScale(1.12);
        img.depth = y + 14;
        this.layer2d.add(img);
      } else {
        g.fillStyle(0x2e7d32, 1); g.fillCircle(x, y, 15);
        g.fillStyle(0x43a047, 1); g.fillCircle(x - 5, y - 5, 11);
        g.fillStyle(0x66bb6a, 1); g.fillCircle(x + 4, y - 8, 8);
        if (rnd() > 0.6) { g.fillStyle(0xf8bbd0, 1); g.fillCircle(x + 6, y + 3, 4); }
      }
    });
    for (const [tx, ty] of LAMPS) {
      if (this.textures.exists('lamp')) {
        const img = this.add.image(tx * TILE, (ty + 0.35) * TILE, 'lamp')
          .setOrigin(0.5, 0.92).setScale(0.58);
        img.depth = (ty + 0.35) * TILE;
        this.layer2d.add(img);
      } else {
        g.fillStyle(0x37474f, 1); g.fillCircle(tx * TILE, ty * TILE, 3);
        g.fillStyle(0xfff3c4, 1); g.fillCircle(tx * TILE, ty * TILE, 2);
      }
    }

    for (const [mx, my] of MANHOLES) {
      if (!this.textures.exists('manhole')) break;
      const img = this.add.image(mx * TILE, my * TILE, 'manhole').setScale(0.9);
      img.depth = -450;
      this.layer2d.add(img);
    }
    for (const [key, tx, ty, scale] of PROPS) {
      if (!this.textures.exists(key)) continue;
      const img = this.add.image(tx * TILE, (ty + 0.3) * TILE, key)
        .setOrigin(0.5, 0.92).setScale(scale);
      img.depth = (ty + 0.3) * TILE;
      this.layer2d.add(img);
    }

    const label = (x, y, text) => {
      const t = this.add.text(x * TILE, y * TILE, text, {
        fontFamily: 'sans-serif', fontSize: '13px', color: '#26313d',
        backgroundColor: 'rgba(255,255,255,0.72)', padding: { x: 5, y: 2 },
      }).setOrigin(0.5, 0.5);
      t.depth = 5000;
      this.layer2d.add(t);
    };
    label(18.5, 4.55, '時計塔広場');
    label(4.5, 12.55, '公園');
    label(10.5, 18.55, '神社');
    label(21.5, 15.5, '商店街');
    label(6.5, 20.55, 'スーパー銭湯');

    // chimney smoke (2D)
    const chimneyB = BUILDINGS.find((b) => b.chimney);
    this.smoke2d = this.add.particles(
      (chimneyB.x + chimneyB.w * 0.72 + 0.14) * TILE, (chimneyB.y + chimneyB.h * 0.3) * TILE, 'smoke', {
        lifespan: 2600, frequency: 420, speedY: { min: -16, max: -10 }, speedX: { min: 2, max: 7 },
        scale: { start: 0.18, end: 0.55 }, alpha: { start: 0.55, end: 0 }, emitting: true,
      });
    this.smoke2d.depth = 6000;
    this.layer2d.add(this.smoke2d);

    // cars + NPCs + player (2D sprites, positions shared with 3D)
    const hasCar = this.textures.exists('car');
    this.carSprites = this.cars.map((car, i) => {
      const useTruck = car.truck && this.textures.exists('truck');
      const s = this.add.image(0, 0, useTruck ? 'truck' : hasCar ? 'car' : 'car' + i)
        .setScale(useTruck ? 0.9 : 0.95);
      if (hasCar || useTruck) s.setTint(car.color);
      this.layer2d.add(s);
      this.sortables.push(s);
      return s;
    });
    this.npcSprites = this.npcs.map((npc, i) => {
      const shadow = this.add.ellipse(0, 0, 20, 8, 0x000000, 0.2);
      const sheet = this.npcSheets[i % this.npcSheets.length];
      const s = this.hasSprites && this.textures.exists(sheet)
        ? this.add.sprite(0, 0, sheet, 1).setOrigin(0.5, 0.92).setScale(1.22)
        : this.add.image(0, 0, 'npc' + i).setOrigin(0.5, 0.92).setScale(1.05);
      this.layer2d.add([shadow, s]);
      this.sortables.push(s);
      return { shadow, s, sheet };
    });
    this.charShadow = this.add.ellipse(0, 0, 22, 9, 0x000000, 0.22);
    this.char2d = this.hasSprites
      ? this.add.sprite(this.charPos.x * TILE, this.charPos.y * TILE, 'char-walk', 1)
        .setOrigin(0.5, 0.92).setScale(1.3)
      : this.add.image(this.charPos.x * TILE, this.charPos.y * TILE, 'char')
        .setOrigin(0.5, 0.92).setScale(1.15);
    this.charDir = 'down';
    this.layer2d.add([this.charShadow, this.char2d]);
    this.sortables.push(this.char2d);
  }

  buildSento2D() {
    this.layerSento = this.add.container(0, 0).setVisible(false);
    const c = document.createElement('canvas');
    c.width = VIEW_W; c.height = VIEW_H;
    const g = c.getContext('2d');
    const pat = (key, fallback) => this.textures.exists(key)
      ? g.createPattern(this.textures.get(key).getSourceImage(), 'repeat') : fallback;
    const fill = (x, y, w, h, style) => {
      g.fillStyle = style;
      g.fillRect(x * TILE, y * TILE, w * TILE, h * TILE);
    };
    fill(0, 0, W, H, '#2c2620');
    fill(1, 1, 16, 9.5, pat('tile-bath-tile', '#bfe0e2'));      // bath hall
    fill(17.5, 1, 9.5, 9.5, pat('tile-stone-floor', '#8a8f96')); // rotenburo
    fill(1, 11, 9.5, 8.5, pat('tile-wood-floor', '#c8a06a'));   // locker room
    fill(11, 11, 16, 8.5, pat('tile-tatami', '#cfc98a'));       // rest area
    fill(1, 20, 26, 5, pat('tile-wood-floor', '#c8a06a'));      // entrance hall
    // walls
    g.fillStyle = '#6b5138';
    const wall = (x, y, w, h) => g.fillRect(x * TILE, y * TILE, w * TILE, h * TILE);
    wall(0.7, 0.7, 26.6, 0.3); wall(0.7, 0.7, 0.3, 24.6); wall(27, 0.7, 0.3, 24.6);
    wall(0.7, 25, 12.3, 0.3); wall(15, 25, 12.3, 0.3);
    wall(1, 10.5, 7, 0.3); wall(9, 10.5, 8, 0.3);          // bath/locker divider (gap x8-9)
    wall(17.2, 1, 0.3, 4); wall(17.2, 6, 0.3, 4.5);        // roten divider (gap y5-6)
    wall(10.5, 11, 0.3, 4); wall(10.5, 16, 0.3, 3.5);      // locker/rest (gap y15-16)
    wall(1, 19.5, 3, 0.3); wall(5, 19.5, 3, 0.3); wall(9, 19.5, 18, 0.3); // hall (gaps x4-5, x8-9)
    this.textures.addCanvas('sento-ground', c);
    const ground = this.add.image(0, 0, 'sento-ground').setOrigin(0, 0);
    ground.depth = -1000;
    this.layerSento.add(ground);

    const put = (key, x, y, scale = 1, originY = 0.92) => {
      if (!this.textures.exists(key)) return;
      const img = this.add.image(x * TILE, y * TILE, key).setOrigin(0.5, originY).setScale(scale);
      img.depth = y * TILE;
      this.layerSento.add(img);
    };
    // bath hall
    put('bath-tub', 4.5, 4.2, 1.7, 0.5); put('bath-tub', 10.5, 4.2, 1.7, 0.5);
    put('bath-tub', 7.5, 8.2, 1.4, 0.5);
    put('sauna-door', 15.6, 2.6, 1.1);
    // rotenburo
    put('bath-tub', 22.5, 5, 2.2, 0.5);
    put('planter', 19, 2, 1); put('planter', 26, 9, 1); put('tree', 25.8, 2.4, 0.8);
    // locker room
    put('locker', 3, 11.9, 1.1); put('locker', 6, 11.9, 1.1); put('locker', 9, 11.9, 1.1);
    put('locker', 3, 18.6, 1.1); put('locker', 6, 18.6, 1.1);
    // rest area
    put('massage-chair', 13, 13.4, 1.1, 0.5); put('massage-chair', 15, 13.4, 1.1, 0.5);
    put('massage-chair', 17, 13.4, 1.1, 0.5);
    put('manga-shelf', 21.5, 12, 1.2); put('manga-shelf', 24.5, 12, 1.2);
    put('vending-drink', 26.2, 15, 1.1); put('vending-drink', 26.2, 17.2, 1.1);
    put('bench', 20, 16.5, 1.2, 0.5); put('bench', 23.5, 16.5, 1.2, 0.5);
    // entrance hall
    put('getabako', 4, 24.4, 1.2); put('getabako', 7.5, 24.4, 1.2);
    put('ticket-machine', 11, 24.5, 1.1);
    put('noren-men', 4.5, 20.1, 1.1); put('noren-women', 8.5, 20.1, 1.1);
    put('planter', 16, 24.4, 1); put('planter', 24, 24.4, 1);

    const label = (x, y, text) => {
      const t = this.add.text(x * TILE, y * TILE, text, {
        fontSize: '14px', color: '#3a2c1c', fontFamily: 'sans-serif',
        backgroundColor: 'rgba(255,248,230,0.85)', padding: { x: 6, y: 2 },
      }).setOrigin(0.5);
      t.depth = 5000;
      this.layerSento.add(t);
    };
    label(8.5, 1.6, '大浴場'); label(22.5, 1.6, '露天風呂');
    label(5.5, 14.8, '脱衣所'); label(19, 18.6, '湯上がり休憩処');
    label(4.5, 21.2, '男湯'); label(8.5, 21.2, '女湯');
    label(14, 24.9, '玄関（下で出る）');

    if (this.textures.exists('npc5-walk')) {
      const regular = this.add.sprite(20 * TILE, 16.2 * TILE, 'npc5-walk', 1)
        .setOrigin(0.5, 0.92).setScale(1.22);
      regular.depth = 16.2 * TILE;
      this.layerSento.add(regular);
    }
    if (this.textures.exists('npc1-walk')) {
      const guest = this.add.sprite(13.2 * TILE, 22.6 * TILE, 'npc1-walk', 1)
        .setOrigin(0.5, 0.92).setScale(1.22);
      guest.depth = 22.6 * TILE;
      this.layerSento.add(guest);
    }

    this.steam2d = [];
    for (const [sx, sy] of [[4.5, 4.2], [10.5, 4.2], [7.5, 8.2], [22.5, 5]]) {
      for (let i = 0; i < 5; i++) {
        const img = this.add.image(sx * TILE, sy * TILE, 'smoke')
          .setScale(1.6).setAlpha(0.25);
        img.depth = 4000;
        this.layerSento.add(img);
        this.steam2d.push({ img, x: sx, y: sy, phase: (i * 0.37 + sx) % 1 });
      }
    }

    this.sentoSolids = [
      [2.4, 2.6, 4.2, 3.2], [8.4, 2.6, 4.2, 3.2], [5.6, 6.8, 3.8, 2.8], // tubs
      [20.2, 3.4, 4.6, 3.2], // roten tub
      [15, 1.2, 1.2, 1.6],   // sauna
      [1.4, 11.2, 9.2, 0.9], [1.4, 17.9, 6.2, 0.9], // lockers
      [12.2, 12.4, 5.6, 2], [19.8, 11.2, 6.4, 1], [25.7, 14, 1, 4], // rest furniture
      [2.2, 23.6, 7.6, 1], [10.5, 23.7, 1, 1], // getabako + ticket
      [1, 10.4, 7, 0.5], [9, 10.4, 8, 0.5],
      [17.1, 1, 0.5, 4], [17.1, 6, 0.5, 4.6],
      [10.4, 11, 0.5, 4], [10.4, 16, 0.5, 3.6],
      [1, 19.4, 3, 0.5], [5, 19.4, 3, 0.5], [9, 19.4, 18, 0.5],
    ];
  }

  enterSento() {
    this.area = 'sento';
    this.charPos = { x: 14, y: 23.6 };
    this.moveTarget = null;
    this.layer2d.remove([this.charShadow, this.char2d]);
    this.layerSento.add([this.charShadow, this.char2d]);
    this.setView(this.view || '2d');
  }

  exitSento() {
    this.area = 'town';
    this.charPos = { x: SENTO_DOOR.x, y: SENTO_DOOR.y + 0.55 };
    this.moveTarget = null;
    this.layerSento.remove([this.charShadow, this.char2d]);
    this.layer2d.add([this.charShadow, this.char2d]);
    this.setView(this.view);
  }

  buildSento3D() {
    const world = this.add.world3D(VIEW_W / 2, VIEW_H / 2, VIEW_W * 1.5, VIEW_H * 1.5).setScale(1 / 1.5);
    this.worldSento = world;
    world.setSky('sky');
    world.setAmbientColor(0xa89880);
    world.setDirectionalLight(-0.3, -1, -0.2, 0xffe8c8, 0.9);
    world.setShadows(64, 1024, 0.3);
    world.setGlow(1.2, 1, 0.25);
    world.setTiledLights();
    world.addPlane(0, 0, 0, W * T3, H * T3, 'sento-ground');

    const wallMat = (x, y, w, h, height, tint) => {
      const m = world.addBox(wx(x + w / 2), height / 2, wz(y + h / 2), w * T3, height, h * T3, 'white');
      m.setTint(tint);
      m.setCastShadow(true);
      return m;
    };
    // perimeter + dividers (low walls so the dollhouse view stays readable)
    wallMat(0.7, 0.7, 26.6, 0.3, 2.6, 0x8a6a4a);
    wallMat(0.7, 0.7, 0.3, 24.6, 2.6, 0x8a6a4a);
    wallMat(27, 0.7, 0.3, 24.6, 2.6, 0x8a6a4a);
    wallMat(0.7, 25, 12.3, 0.3, 2.6, 0x8a6a4a);
    wallMat(15, 25, 12.3, 0.3, 2.6, 0x8a6a4a);
    wallMat(1, 10.5, 7, 0.3, 2.2, 0x7a9aa0); wallMat(9, 10.5, 8, 0.3, 2.2, 0x7a9aa0);
    wallMat(17.2, 1, 0.3, 4, 2.2, 0x7a8a90); wallMat(17.2, 6, 0.3, 4.5, 2.2, 0x7a8a90);
    wallMat(10.5, 11, 0.3, 4, 2.2, 0xa88a5f); wallMat(10.5, 16, 0.3, 3.5, 2.2, 0xa88a5f);
    wallMat(1, 19.5, 3, 0.3, 2.2, 0xa88a5f); wallMat(5, 19.5, 3, 0.3, 2.2, 0xa88a5f);
    wallMat(9, 19.5, 18, 0.3, 2.2, 0xa88a5f);

    // tubs: stone rim box + reflective water top + steam
    const tub = (x, y, w, h) => {
      const rim = world.addBox(wx(x + w / 2), 0.45, wz(y + h / 2), w * T3, 0.9, h * T3, 'white');
      rim.setTint(0x9aa4a8); rim.setCastShadow(true);
      const water = world.addBox(wx(x + w / 2), 0.92, wz(y + h / 2), (w - 0.5) * T3, 0.08, (h - 0.5) * T3, 'white');
      water.setTint(0x5fb6d9); water.setReflection(0.45); water.setLighting(false);
      world.addParticles(wx(x + w / 2), 1.1, wz(y + h / 2), 'smoke', {
        lifespan: { min: 2200, max: 3600 }, frequency: 260,
        speed: { min: 0.35, max: 0.6 }, spread: 14, gravityY: 0.5,
        size: { start: 0.9, end: 2.6 }, alpha: { start: 0.32, end: 0 },
        maxParticles: 26,
      });
    };
    tub(2.4, 2.6, 4.2, 3.2); tub(8.4, 2.6, 4.2, 3.2); tub(5.6, 6.8, 3.8, 2.8);
    tub(20.2, 3.4, 4.6, 3.2);

    const bill = (key, x, y, w, h) => {
      if (!this.textures.exists(key)) return;
      const b = world.addBillboard(wx(x), 0, wz(y), key);
      b.setSize(w, h);
      b.setLighting(false);
      b.setCastShadow(true);
    };
    bill('sauna-door', 15.6, 2.2, 1.7, 2.8);
    bill('locker', 3, 11.7, 3.4, 1.7); bill('locker', 6, 11.7, 3.4, 1.7); bill('locker', 9, 11.7, 3.4, 1.7);
    bill('locker', 3, 18.4, 3.4, 1.7); bill('locker', 6, 18.4, 3.4, 1.7);
    bill('massage-chair', 13, 13.2, 1.5, 2); bill('massage-chair', 15, 13.2, 1.5, 2);
    bill('massage-chair', 17, 13.2, 1.5, 2);
    bill('manga-shelf', 21.5, 11.8, 3.6, 2.4); bill('manga-shelf', 24.5, 11.8, 3.6, 2.4);
    bill('vending-drink', 26.2, 15, 1.2, 1.9); bill('vending-drink', 26.2, 17.2, 1.2, 1.9);
    bill('getabako', 4, 24.2, 3.6, 1.8); bill('getabako', 7.5, 24.2, 3.6, 1.8);
    bill('ticket-machine', 11, 24.3, 1.7, 2.3);
    bill('noren-men', 4.5, 19.9, 2.2, 2.2); bill('noren-women', 8.5, 19.9, 2.2, 2.2);
    bill('tree', 25.8, 2.4, 2.6, 3.4);
    bill('npc5-walk', 20, 16.2, 1.4, 2.1);
    bill('npc1-walk', 13.2, 22.6, 1.4, 2.1);

    this.char3dSento = world.addBillboard(wx(14), 0, wz(23.6),
      this.hasSprites ? 'char-walk' : 'char');
    if (this.hasSprites) this.char3dSento.setFrame(1);
    this.char3dSento.setSize(1.4, 2.1);
    this.char3dSento.setLighting(false);
    this.char3dSento.setCastShadow(true);

    this.orbitSento = world.createOrbitControl({
      target: { x: 0, y: 0, z: 0 },
      minPitch: 0.18, maxPitch: 1.35,
      minDistance: 18, maxDistance: 110,
      lerp: 0.16,
    });
    this.orbitSento.setRotation(0, 0.68);
    this.orbitSento.setDistance(62);
    this.orbitSento.snap();
    world.setVisible(false);
  }

  build3D() {
    // Supersample: render the world at 1.5x and scale down for smooth edges.
    const world = this.add.world3D(VIEW_W / 2, VIEW_H / 2, VIEW_W * 1.5, VIEW_H * 1.5).setScale(1 / 1.5);
    this.world = world;
    // The painted sky asset bands badly as a panorama; keep the procedural
    // gradient for the sky and use the asset only for reflections.
    world.setSky('sky');
    world.setEnvironment(this.textures.exists('sky-tex') ? 'sky-tex' : 'sky');
    world.setAmbientColor(0x77879a);
    world.setDirectionalLight(-0.45, -1, -0.3, 0xfff0d8, 1.0);
    world.setFog(0xcfe8f5, 130, 240);
    world.setShadows(72, 1024, 0.38);
    world.setGlow(1.2, 1, 0.25);
    world.setTiledLights();

    world.addPlane(0, 0, 0, W * T3, H * T3, 'ground');

    const pond = world.addCylinder(wx(POND.x), 0.07, wz(POND.y), POND.rx * T3, 0.14, 'white');
    pond.setTint(0x4aa3d8); pond.setScale(1, 1, POND.ry / POND.rx); pond.setReflection(0.35);

    // reusable lathe geometries: tree trunk, lamp post, fountain basin
    world.createLathe('trunk', [0, 0, 0.2, 0, 0.13, 0.7, 0.1, 1.25, 0, 1.3], 8);
    world.createLathe('lampPost', [0, 0, 0.22, 0, 0.22, 0.18, 0.08, 0.3, 0.07, 2.2, 0.16, 2.35, 0, 2.4], 10);
    world.createLathe('basin', [0, 0, 1.55, 0, 1.7, 0.35, 1.72, 0.62, 1.5, 0.66, 1.42, 0.4, 0.3, 0.34, 0.24, 1.15, 0.42, 1.3, 0.42, 1.48, 0, 1.55], 20);

    BUILDINGS.forEach((b, i) => {
      const cx = wx(b.x + b.w / 2), cz = wz(b.y + b.h / 2);
      const bw = b.w * T3 - 0.18, bd = b.h * T3 - 0.18;
      const wallKey = this.textures.exists('wall-tex') ? 'wall-tex' : 'wall';
      const body = world.addBox(cx, b.height / 2, cz, bw, b.height, bd, b.clock ? 'clock' : wallKey);
      // The wall asset is already cream-colored; tint with a lightened wall
      // color so windows stay blue instead of going muddy.
      const wc = Phaser.Display.Color.IntegerToColor(b.wall);
      body.setTint(Phaser.Display.Color.GetColor(
        Math.round(wc.red + (255 - wc.red) * 0.45),
        Math.round(wc.green + (255 - wc.green) * 0.45),
        Math.round(wc.blue + (255 - wc.blue) * 0.45)));
      body.setCastShadow(true);
      if (b.clock) body.setTextureRepeat(1, 1);
      else body.setTextureRepeat(Math.max(1, Math.round(b.w)), Math.max(1, Math.round(b.height / 3.4)));

      if (b.type === 'gable') {
        const roofH = 1.7;
        const key = 'gable' + i;
        world.createExtrude(key, [
          -(bw / 2 + 0.22), 0, bw / 2 + 0.22, 0, 0, roofH,
        ], bd + 0.4, null, false);
        const roof = world.addMesh(cx, b.height - 0.02, cz, key);
        const roofKey = b.roofTex && this.textures.exists(b.roofTex) ? b.roofTex : 'roof-tex';
        if (this.textures.exists(roofKey)) {
          roof.setTexture(roofKey);
          roof.setTextureRepeat(2.5, 2);
        }
        roof.setTint(b.roof);
        roof.setCastShadow(true);
        if (b.chimney) {
          const ch = world.addBox(cx + bw * 0.24, b.height + roofH * 0.72, cz, 0.55, 1.3, 0.55, 'white');
          ch.setTint(0x9e6b5a); ch.setCastShadow(true);
          this.chimneyTop = { x: cx + bw * 0.24, y: b.height + roofH * 0.72 + 0.75, z: cz };
        }
      } else if (b.type === 'pyramid') {
        const roofH = Math.min(2.6, 1.0 + Math.min(b.w, b.h) * 0.6);
        const roof = world.addCone(cx, b.height + roofH / 2, cz, (bw / 2) * Math.SQRT2 + 0.18, roofH,
          this.textures.exists('roof-tex') ? 'roof-tex' : 'white', undefined, 4);
        if (this.textures.exists('roof-tex')) roof.setTextureRepeat(4, 1.5);
        roof.setTint(b.roof);
        roof.setRotation(0, Math.PI / 4, 0);
        roof.setScale(1, 1, bd / bw);
        roof.setCastShadow(true);
      } else {
        const slab = world.addBox(cx, b.height + 0.14, cz, bw + 0.28, 0.28, bd + 0.28,
          this.textures.exists('roof-tex') ? 'roof-tex' : 'white');
        if (this.textures.exists('roof-tex')) slab.setTextureRepeat(b.w, b.h);
        slab.setTint(b.roof); slab.setCastShadow(true);
        const unit = world.addBox(cx + bw * 0.22, b.height + 0.55, cz - bd * 0.18, 1.1, 0.55, 0.9, 'white');
        unit.setTint(0x9aa5ad);
      }

      if (this.facadeKeys[i]) {
        world.addDecal(cx, b.sento ? 1.7 : 1.12, cz + bd / 2 + 0.02, 0, 0, 1, b.sento ? 10.5 : bw * 0.94, this.facadeKeys[i]);
      }
      if (b.sign) {
        // awning + sign decal on the south face
        const awn = world.addBox(cx, 2.15, cz + bd / 2 + 0.42, bw * 0.82, 0.1, 1.0, 'white');
        awn.setTint(b.roof);
        awn.setRotation(0.42, 0, 0);
        awn.setCastShadow(true);
        world.addDecal(cx, 3.1, cz + bd / 2 + 0.02, 0, 0, 1, Math.min(3.4, bw * 0.7), this.signKeys[i]);
      }
    });

    // fountain: lathe basin + reflective water + spray particles
    const fx = wx(FOUNTAIN.x), fz = wz(FOUNTAIN.y);
    const basin = world.addMesh(fx, 0, fz, 'basin');
    basin.setTint(0xaeb9c2); basin.setCastShadow(true);
    const water = world.addCylinder(fx, 0.52, fz, 1.42, 0.1, 'white');
    water.setTint(0x4aa3d8); water.setReflection(0.45);
    world.addParticles(fx, 1.55, fz, 'soft', {
      lifespan: { min: 500, max: 950 }, frequency: 24,
      speed: { min: 1.6, max: 2.6 }, spread: 26, gravityY: -5.5,
      size: { start: 0.34, end: 0.1 }, alpha: { start: 0.85, end: 0 },
      tint: 0xd8f2fd, maxParticles: 90,
    });

    // torii
    const tx = wx(TORII.x), tz = wz(TORII.y);
    for (const dx of [-1.5, 1.5]) {
      const post = world.addCylinder(tx + dx, 1.5, tz, 0.2, 3.0, 'white');
      post.setTint(0xc73e2c); post.setCastShadow(true);
    }
    const beam1 = world.addBox(tx, 3.15, tz, 4.4, 0.34, 0.42, 'white');
    beam1.setTint(0xc73e2c); beam1.setCastShadow(true);
    const beam2 = world.addBox(tx, 2.45, tz, 3.6, 0.26, 0.36, 'white');
    beam2.setTint(0xc73e2c);

    // hedges, flower beds, benches, rocks
    for (const [hx, hy, hw, hh] of HEDGES) {
      const hedge = world.addBox(wx(hx + hw / 2), 0.42, wz(hy + hh / 2), hw * T3, 0.85, hh * T3 + 0.3, 'white');
      hedge.setTint(0x2e6b34); hedge.setCastShadow(true);
    }
    const flowerCols = [0xf48fb1, 0xffd54f, 0xffffff, 0xba68c8];
    const frnd = mulberry32(31);
    for (const [fx2, fy2] of FLOWERS) {
      const bed = world.addCylinder(wx(fx2), 0.16, wz(fy2), 0.85, 0.32, 'white');
      bed.setTint(0x3e7d44); bed.setScale(1, 1, 0.62);
      for (let k = 0; k < 7; k++) {
        const dot = world.addSphere(
          wx(fx2) + (frnd() - 0.5) * 1.3, 0.42, wz(fy2) + (frnd() - 0.5) * 0.7, 0.13, 'white');
        dot.setTint(flowerCols[Math.floor(frnd() * 4)]);
      }
    }
    for (const [bx, by, rot] of BENCHES) {
      const bench = world.addContainer(wx(bx), 0, wz(by));
      const seat = world.addBox(0, 0.42, 0, 1.7, 0.12, 0.55, 'white'); seat.setTint(0x8d6e63);
      const back = world.addBox(0, 0.78, 0.26, 1.7, 0.5, 0.1, 'white'); back.setTint(0x8d6e63);
      bench.add([seat, back]);
      if (rot) bench.rotationY = Math.PI / 2;
    }
    for (const [rx, ry, s] of [[6.9, 17.2, 0.55], [1.9, 14.1, 0.4], [8.2, 18.4, 0.7]]) {
      const rock = world.addMesh(wx(rx), s * 0.45, wz(ry), 'sphere7flat');
      rock.setTint(0x9aa5ad);
      rock.setScale(s * 1.5, s, s * 1.2);
      rock.rotationY = rx;
      rock.setCastShadow(true);
    }

    // trees: pixel-art billboards (same art as 2D), low-poly fallback
    const greens = [0x2e7d32, 0x43a047, 0x388e3c, 0x558b2f];
    const rnd = mulberry32(4242);
    TREES.forEach(([ttx, tty], i) => {
      const x = wx(ttx), z = wz(tty);
      if (this.textures.exists('tree')) {
        const key = this.sakura.has(i) && this.textures.exists('tree-pink') ? 'tree-pink' : 'tree';
        const tree = world.addBillboard(x, 0, z, key);
        tree.setSize(2.9, 3.9);
        tree.setLighting(false); // keep the pixel-art colors punchy
        tree.setCastShadow(true);
      } else {
        const trunk = world.addMesh(x, 0, z, 'trunk');
        trunk.setTint(0x6d4c41);
        const crown = world.addMesh(x, 2.05, z, 'sphere8flat');
        crown.setTint(greens[Math.floor(rnd() * greens.length)]);
        crown.setScale(1.15, 1.3, 1.15);
        crown.setCastShadow(true);
        const crown2 = world.addMesh(x + 0.5, 2.8, z - 0.3, 'sphere7flat');
        crown2.setTint(greens[Math.floor(rnd() * greens.length)]);
        crown2.setScale(0.75, 0.85, 0.75);
      }
    });

    // street props as billboards
    for (const [key, tx, ty, , bw2, bh2] of PROPS) {
      if (!this.textures.exists(key)) continue;
      const prop = world.addBillboard(wx(tx), 0, wz(ty), key);
      prop.setSize(bw2, bh2);
      prop.setLighting(false);
      prop.setCastShadow(true);
    }
    for (const [mx, my] of MANHOLES) {
      if (!this.textures.exists('manhole')) break;
      world.addDecal(wx(mx), 0.03, wz(my), 0, 1, 0, 0.95, 'manhole');
    }

    // lamps: lathe posts, glowing heads, real point lights (tiled)
    for (const [ltx, lty] of LAMPS) {
      if (this.textures.exists('lamp')) {
        const post = world.addBillboard(wx(ltx), 0, wz(lty), 'lamp');
        post.setSize(1.15, 2.3);
        post.setLighting(false);
      } else {
        const post = world.addMesh(wx(ltx), 0, wz(lty), 'lampPost');
        post.setTint(0x37474f);
      }
      const head = world.addSphere(wx(ltx), 2.62, wz(lty), 0.27, 'white');
      head.setTint(0xfff3c4);
      head.setLighting(false);
      head.setGlow(0.9);
      world.addLight(wx(ltx), 2.6, wz(lty), 7, 0xffd9a0, 0.55);
    }

    // drifting clouds
    this.clouds = [];
    const crnd = mulberry32(2024);
    for (let i = 0; i < 6; i++) {
      const cloud = world.addContainer(-46 + crnd() * 92, 29 + crnd() * 7, -36 + crnd() * 72);
      const puffs = 3 + Math.floor(crnd() * 3);
      for (let p = 0; p < puffs; p++) {
        const puff = world.addSphere((p - puffs / 2) * 1.9, crnd() * 0.7, (crnd() - 0.5) * 2.0, 1.5 + crnd() * 1.0, 'white');
        puff.setTint(0xffffff);
        puff.setScale(1.25, 0.55, 1);
        puff.setLighting(false);
        puff.setAlpha(0.85);
        cloud.add(puff);
      }
      this.clouds.push(cloud);
    }

    // chimney smoke (3D)
    if (this.chimneyTop) {
      world.addParticles(this.chimneyTop.x, this.chimneyTop.y, this.chimneyTop.z, 'smoke', {
        lifespan: { min: 1800, max: 3000 }, frequency: 380,
        speed: { min: 0.7, max: 1.1 }, spread: 12, gravityY: 0.55,
        size: { start: 0.5, end: 1.7 }, alpha: { start: 0.5, end: 0 },
        maxParticles: 24,
      });
    }

    // cars: container models built from shapes
    this.carMeshes = this.cars.map((car) => {
      const model = world.addContainer(0, 0, 0);
      const body = world.addBox(0, 0.52, 0, 1.55, 0.62, 3.1, 'white');
      body.setTint(car.color); body.setCastShadow(true);
      const cabin = world.addBox(0, 1.02, 0.18, 1.32, 0.55, 1.55, 'white');
      cabin.setTint(0x2c3e50); cabin.setReflection(0.25);
      model.add([body, cabin]);
      const wheels = [];
      for (const [ox, oz] of [[-0.78, -1.02], [0.78, -1.02], [-0.78, 1.02], [0.78, 1.02]]) {
        const holder = world.addContainer(ox, 0.34, oz);
        const wheel = world.addCylinder(0, 0, 0, 0.34, 0.26, 'white', undefined, 12);
        wheel.setRotation(0, 0, Math.PI / 2);
        wheel.setTint(0x22262e);
        holder.add(wheel);
        model.add(holder);
        wheels.push(holder);
      }
      const lightL = world.addBox(-0.48, 0.55, -1.56, 0.34, 0.18, 0.06, 'white');
      lightL.setTint(0xfff3c4); lightL.setLighting(false); lightL.setGlow(0.7);
      const lightR = world.addBox(0.48, 0.55, -1.56, 0.34, 0.18, 0.06, 'white');
      lightR.setTint(0xfff3c4); lightR.setLighting(false); lightR.setGlow(0.7);
      model.add([lightL, lightR]);
      if (car.truck) model.setScale(1.05, 1.25, 1.45);
      return { model, wheels };
    });

    // NPC billboards + player billboard
    this.npcMeshes = this.npcs.map((npc, i) => {
      const sheet = this.npcSheets[i % this.npcSheets.length];
      const useSheet = this.hasSprites && this.textures.exists(sheet);
      const b = world.addBillboard(wx(npc.x), 0, wz(npc.y), useSheet ? sheet : 'npc' + i);
      if (useSheet) b.setFrame(1);
      b.setSize(1.3, 1.95);
      b.setLighting(false);
      b.setCastShadow(true);
      return b;
    });
    this.char3d = world.addBillboard(wx(this.charPos.x), 0, wz(this.charPos.y),
      this.hasSprites ? 'char-walk' : 'char');
    if (this.hasSprites) this.char3d.setFrame(1);
    this.char3d.setSize(1.4, 2.1);
    this.char3d.setLighting(false);
    this.char3d.setCastShadow(true);

    world.camera.setPosition(20, 30, 34);
    world.camera.lookAt(0, 0, 0);
    this.orbit = world.createOrbitControl({
      target: { x: 0, y: 0, z: 0 },
      minPitch: 0.18, maxPitch: 1.35,
      minDistance: 20, maxDistance: 110,
      lerp: 0.16,
    });
  }

  bindInput() {
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.input.keyboard.on('keydown-ONE', () => this.setView('2d'));
    this.input.keyboard.on('keydown-TWO', () => this.setView('3d'));
    this.input.on('pointerdown', (p) => {
      if (this.view !== '2d') return;
      this.moveTarget = { x: p.worldX / TILE, y: p.worldY / TILE };
    });
    document.getElementById('btn2d').addEventListener('click', () => this.setView('2d'));
    document.getElementById('btn3d').addEventListener('click', () => this.setView('3d'));
    document.getElementById('btnCam').addEventListener('click', () => {
      this.camMode = this.camMode === 'walk' ? 'full' : 'walk';
      this.applyCamera();
    });
    this.follow = false;
    const btnFollow = document.getElementById('btnFollow');
    btnFollow.addEventListener('click', () => {
      this.follow = !this.follow;
      btnFollow.classList.toggle('active', this.follow);
      btnFollow.textContent = this.follow ? '箱庭' : '追従';
      if (this.follow) this.orbit.setDistance(26);
      else { this.orbit.setTarget(0, 0, 0); this.orbit.setDistance(52); }
    });

    // Virtual joystick (touch / mouse drag), works in both views.
    this.stickVec = { x: 0, y: 0 };
    const stick = document.getElementById('stick');
    const knob = document.getElementById('stickKnob');
    let stickId = null;
    const setKnob = (dx, dy) => {
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    };
    const stickMove = (e) => {
      const r = stick.getBoundingClientRect();
      let dx = e.clientX - (r.left + r.width / 2);
      let dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy), max = 38;
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      setKnob(dx, dy);
      this.stickVec.x = dx / max;
      this.stickVec.y = dy / max;
      this.moveTarget = null;
    };
    stick.addEventListener('pointerdown', (e) => {
      stickId = e.pointerId;
      stick.setPointerCapture(stickId);
      stickMove(e);
    });
    stick.addEventListener('pointermove', (e) => {
      if (e.pointerId === stickId) stickMove(e);
    });
    const stickEnd = (e) => {
      if (e.pointerId !== stickId) return;
      stickId = null;
      this.stickVec.x = 0; this.stickVec.y = 0;
      setKnob(0, 0);
    };
    stick.addEventListener('pointerup', stickEnd);
    stick.addEventListener('pointercancel', stickEnd);
  }

  applyCamera() {
    const cam = this.cameras.main;
    if (this.view === '3d') { cam.stopFollow(); cam.setZoom(1); cam.setScroll(0, 0); return; }
    if (this.camMode === 'walk' && this.char2d) {
      cam.setZoom(2.4);
      cam.startFollow(this.char2d, true, 0.12, 0.12);
    } else { cam.stopFollow(); cam.setZoom(1); cam.setScroll(0, 0); }
    const b = document.getElementById('btnCam');
    if (b) b.textContent = this.camMode === 'walk' ? '全景' : '散策';
  }

  setView(view) {
    this.view = view;
    const inSento = this.area === 'sento';
    this.layer2d.setVisible(view === '2d' && !inSento);
    this.layerSento.setVisible(view === '2d' && inSento);
    this.world.setVisible(view === '3d' && !inSento);
    if (this.worldSento) this.worldSento.setVisible(view === '3d' && inSento);
    document.getElementById('btn2d').classList.toggle('active', view === '2d');
    document.getElementById('btn3d').classList.toggle('active', view === '3d');
    document.getElementById('btnFollow').hidden = view !== '3d' || this.area === 'sento';
    document.getElementById('btnCam').hidden = view !== '2d';
    this.applyCamera();
    document.getElementById('hint').textContent = this.area === 'sento'
      ? 'スーパー銭湯の中'
      : view === '2d'
        ? 'タップ／スティック／WASDで移動'
        : 'ドラッグで回転・ホイールでズーム／スティック・WASDで移動';
  }

  collides(x, y) {
    if (this.area === 'sento') {
      if (x < 1.2 || y < 1.2 || x > W - 1.2 || y > H - 0.9) return true;
      for (const [sx, sy, sw, sh] of this.sentoSolids) {
        if (x > sx - 0.25 && x < sx + sw + 0.25 && y > sy - 0.25 && y < sy + sh + 0.25) return true;
      }
      return false;
    }
    if (x < 0.4 || y < 0.4 || x > W - 0.4 || y > H - 0.4) return true;
    for (const b of BUILDINGS) {
      if (b.sento && inSentoDoorway(x, y)) continue; // gap only at the south entrance
      if (x > b.x - 0.28 && x < b.x + b.w + 0.28 && y > b.y - 0.28 && y < b.y + b.h + 0.28) return true;
    }
    const dx = (x - POND.x) / (POND.rx + 0.2), dy = (y - POND.y) / (POND.ry + 0.2);
    if (dx * dx + dy * dy < 1) return true;
    const fx = x - FOUNTAIN.x, fy = y - FOUNTAIN.y;
    if (fx * fx + fy * fy < 0.95 * 0.95) return true;
    return false;
  }

  update(_time, delta) {
    const dt = Math.min(delta, 50) / 1000;

    // clock + lighting
    this.timeOfDay = (this.timeOfDay + dt / 20) % 24;
    const h = this.timeOfDay;
    const darkness = h < 5 ? 1 : h < 7 ? 1 - (h - 5) / 2
      : h < 17 ? 0 : h < 19.5 ? (h - 17) / 2.5 : 1;
    const dusk = Math.max(0, 1 - Math.abs(h - 18.2) / 1.4);
    const overlayAlpha = (darkness * 0.42 + dusk * 0.1) * (this.area === 'sento' ? 0.3 : 1);
    this.nightOverlay.setFillStyle(dusk > darkness ? 0x8a4a2a : 0x141e46, overlayAlpha);
    for (const glow of this.lampGlows) {
      glow.setAlpha(darkness * 0.55);
      glow.setVisible(this.area === 'town' && this.view === '2d');
    }
    if (!this.clockEl) this.clockEl = document.getElementById('clock');
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    const label = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    if (this.clockEl.textContent !== label) this.clockEl.textContent = label;
    if (Math.abs(darkness - (this.lastDarkness ?? -1)) > 0.04) {
      this.lastDarkness = darkness;
      const amb = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(0x77879a),
        Phaser.Display.Color.IntegerToColor(0x2a3450), 100, darkness * 100);
      this.world.setAmbientColor(Phaser.Display.Color.GetColor(amb.red, amb.green, amb.blue));
    }

    // player
    const speed = 4.2;
    let vx = 0, vy = 0;
    const k = this.keys;
    if (k.A.isDown || k.LEFT.isDown) vx -= 1;
    if (k.D.isDown || k.RIGHT.isDown) vx += 1;
    if (k.W.isDown || k.UP.isDown) vy -= 1;
    if (k.S.isDown || k.DOWN.isDown) vy += 1;
    if (this.stickVec && (Math.abs(this.stickVec.x) > 0.12 || Math.abs(this.stickVec.y) > 0.12)) {
      vx += this.stickVec.x;
      vy += this.stickVec.y;
    }
    if (vx || vy) {
      this.moveTarget = null;
      const len = Math.hypot(vx, vy);
      vx = (vx / len) * speed * dt;
      vy = (vy / len) * speed * dt;
    } else if (this.moveTarget) {
      const dx = this.moveTarget.x - this.charPos.x;
      const dy = this.moveTarget.y - this.charPos.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.12) this.moveTarget = null;
      else {
        const step = Math.min(dist, speed * dt);
        vx = (dx / dist) * step;
        vy = (dy / dist) * step;
      }
    }
    const prevX = this.charPos.x, prevY = this.charPos.y;
    if (vx && !this.collides(this.charPos.x + vx, this.charPos.y)) this.charPos.x += vx;
    if (vy && !this.collides(this.charPos.x, this.charPos.y + vy)) this.charPos.y += vy;
    if (this.area === 'town'
      && inSentoDoorway(this.charPos.x, this.charPos.y) && this.charPos.y < SENTO_DOOR.y + 0.05) {
      this.enterSento();
    } else if (this.area === 'sento'
      && this.charPos.x > 13 && this.charPos.x < 15 && this.charPos.y > 24.75) {
      this.exitSento();
    }
    const moving = Math.abs(this.charPos.x - prevX) + Math.abs(this.charPos.y - prevY) > 0.0001;
    if (moving) {
      this.charDir = Math.abs(vx) > Math.abs(vy)
        ? (vx > 0 ? 'right' : 'left') : (vy > 0 ? 'down' : 'up');
    }
    if (this.hasSprites) {
      const row = { down: 0, left: 1, right: 2, up: 3 }[this.charDir];
      if (moving) this.char2d.play('char-walk-' + this.charDir, true);
      else { this.char2d.stop(); this.char2d.setFrame(row * 4 + 1); }
      const frame = row * 4 + (moving ? Math.floor(_time / 125) % 4 : 1);
      if (frame !== this.charFrame) { this.charFrame = frame; this.char3d.setFrame(frame); }
    }
    this.char2d.setPosition(this.charPos.x * TILE, this.charPos.y * TILE);
    this.charShadow.setPosition(this.charPos.x * TILE, this.charPos.y * TILE + 2);
    this.char3d.setPosition(wx(this.charPos.x), 0, wz(this.charPos.y));
    if (this.char3dSento) {
      this.char3dSento.setPosition(wx(this.charPos.x), 0, wz(this.charPos.y));
      if (this.hasSprites && this.charFrame !== undefined) this.char3dSento.setFrame(this.charFrame);
    }
    if (this.follow && this.view === '3d') {
      this.orbit.setTarget(wx(this.charPos.x), 1, wz(this.charPos.y));
    }

    // sento steam (2D)
    if (this.steam2d) {
      for (const st of this.steam2d) {
        st.phase = (st.phase + dt * 0.14) % 1;
        const t = st.phase;
        st.img.setPosition(
          (st.x + Math.sin(t * 9 + st.x) * 0.35) * TILE,
          (st.y - t * 1.7) * TILE);
        st.img.setScale(1.2 + t * 2.2);
        st.img.setAlpha(0.3 * (1 - t));
      }
    }

    // cars (wrap around the town edges)
    this.cars.forEach((car, i) => {
      car.pos += car.dir * car.speed * dt;
      const span = car.path === 'h' ? W + 4 : H + 4;
      if (car.pos > span - 2) car.pos = -2;
      if (car.pos < -2) car.pos = span - 2;
      const tx = car.path === 'h' ? car.pos : car.lane;
      const ty = car.path === 'h' ? car.lane : car.pos;
      const sprite = this.carSprites[i];
      sprite.setPosition(tx * TILE, ty * TILE);
      sprite.setRotation(car.path === 'h'
        ? (car.dir > 0 ? Math.PI / 2 : -Math.PI / 2)
        : (car.dir > 0 ? Math.PI : 0));
      const { model, wheels } = this.carMeshes[i];
      model.setPosition(wx(tx), 0, wz(ty));
      model.rotationY = car.path === 'h'
        ? (car.dir > 0 ? -Math.PI / 2 : Math.PI / 2)
        : (car.dir > 0 ? Math.PI : 0);
      for (const wheel of wheels) wheel.rotationX -= car.speed * T3 * dt / 0.34;
    });

    // NPCs stroll between waypoints
    const nightTime = h >= 21.5 || h < 5.5;
    this.npcs.forEach((npc, i) => {
      const home = [[2.5, 4.4], [6.5, 4.4], [10.5, 4.4], [2.5, 8.4], [6.5, 8.4]][i % 5];
      const [tx, ty] = nightTime ? home : npc.wp[npc.next];
      const dx = tx - npc.x, dy = ty - npc.y;
      const dist = Math.hypot(dx, dy);
      let walking = false;
      if (npc.wait > 0) {
        npc.wait -= dt;
      } else if (dist < 0.15) {
        npc.next = (npc.next + 1) % npc.wp.length;
        npc.wait = 1.2 + ((i * 37 + npc.next * 13) % 10) / 10 * 2.2; // linger a while
      } else {
        npc.x += (dx / dist) * npc.speed * dt;
        npc.y += (dy / dist) * npc.speed * dt;
        npc.dir = Math.abs(dx) > Math.abs(dy)
          ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        walking = true;
      }
      const { s, shadow, sheet } = this.npcSprites[i];
      if (this.hasSprites && s.play) {
        const row = { down: 0, left: 1, right: 2, up: 3 }[npc.dir];
        if (walking) {
          s.play(sheet + '-' + npc.dir, true);
          const frame = row * 4 + Math.floor(_time / 140 + i) % 4;
          if (frame !== npc.frame) { npc.frame = frame; this.npcMeshes[i].setFrame(frame); }
        } else {
          s.stop();
          s.setFrame(row * 4 + 1);
          if (npc.frame !== row * 4 + 1) { npc.frame = row * 4 + 1; this.npcMeshes[i].setFrame(npc.frame); }
        }
      }
      s.setPosition(npc.x * TILE, npc.y * TILE);
      shadow.setPosition(npc.x * TILE, npc.y * TILE + 2);
      this.npcMeshes[i].setPosition(wx(npc.x), 0, wz(npc.y));
    });

    // back-to-front draw order by ground Y (2D)
    for (const obj of this.sortables) obj.depth = obj.y;
    this.charShadow.depth = this.char2d.y - 0.5;
    this.npcSprites.forEach(({ s, shadow }) => { shadow.depth = s.y - 0.5; });
    this.layer2d.sort('depth');

    // clouds drift
    for (const cloud of this.clouds) {
      cloud.x += dt * 0.55;
      if (cloud.x > 58) cloud.x = -58;
    }
  }
}

new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: VIEW_W,
  height: VIEW_H,
  backgroundColor: '#9fd4f0',
  pixelArt: true,
  render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [TownScene],
});
