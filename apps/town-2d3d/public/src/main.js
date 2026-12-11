import Phaser from 'phaser';

// ---- Shared town layout (single source of truth for 2D and 3D) ----
const W = 28;            // tiles
const H = 20;            // tiles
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

// x, y, w, h in tiles; height in 3D units; wall/roof colors; roof type
const BUILDINGS = [
  // NW houses
  { x: 1, y: 1, w: 3, h: 3, height: 3.2, wall: 0xf3e2c7, roof: 0xb5523c, type: 'pyramid' },
  { x: 5, y: 1, w: 3, h: 3, height: 3.6, wall: 0xe8eef2, roof: 0x3c5a78, type: 'pyramid' },
  { x: 9, y: 1, w: 3, h: 3, height: 3.2, wall: 0xf7ead9, roof: 0x7a4a2b, type: 'pyramid' },
  { x: 1, y: 5, w: 3, h: 3, height: 3.4, wall: 0xeef0e2, roof: 0x5d7a3c, type: 'pyramid' },
  { x: 5, y: 5, w: 3, h: 3, height: 3.2, wall: 0xf6e3e3, roof: 0x94505e, type: 'pyramid' },
  { x: 9, y: 5, w: 3, h: 3, height: 4.0, wall: 0xfdf6e3, roof: 0x2e7d6b, type: 'flat' },
  // NE offices + clock tower on the plaza
  { x: 16, y: 1, w: 4, h: 3, height: 10, wall: 0xcfd8e3, roof: 0x5a6b7d, type: 'flat' },
  { x: 21, y: 1, w: 3, h: 3, height: 13, wall: 0xe3d5c8, roof: 0x6b5a4a, type: 'flat' },
  { x: 25, y: 1, w: 2, h: 3, height: 16, wall: 0xb9c9d9, roof: 0x44586e, type: 'flat' },
  { x: 22, y: 5, w: 4, h: 3, height: 4.6, wall: 0xf2d8d8, roof: 0xa33e4f, type: 'flat' },
  { x: 20, y: 5, w: 1, h: 1, height: 11, wall: 0xe8ddc9, roof: 0x37506b, type: 'pyramid', clock: true },
  // SE shopping street
  { x: 16, y: 12, w: 3, h: 3, height: 4.2, wall: 0xffe9b8, roof: 0xc96f2e, type: 'flat' },
  { x: 20, y: 12, w: 3, h: 3, height: 4.8, wall: 0xd9ecd2, roof: 0x4a7d4f, type: 'flat' },
  { x: 24, y: 12, w: 3, h: 3, height: 4.2, wall: 0xf6d7e8, roof: 0x96517c, type: 'flat' },
  { x: 16, y: 16, w: 4, h: 3, height: 6.4, wall: 0xe8e0f2, roof: 0x5f5391, type: 'flat' },
  { x: 21, y: 16, w: 3, h: 3, height: 4.0, wall: 0xfdeed3, roof: 0xb5793c, type: 'pyramid' },
  { x: 25, y: 16, w: 2, h: 3, height: 7.6, wall: 0xd3e6ea, roof: 0x3e6b7a, type: 'flat' },
  // Shrine hall south-center
  { x: 10, y: 14, w: 2, h: 3, height: 3.8, wall: 0xf5efe4, roof: 0x8c3b2e, type: 'pyramid' },
];

const TREES = [
  // park
  [2, 14], [7, 14], [2, 18], [7, 18], [5.6, 13.6], [1.6, 16], [7.6, 16.2],
  // plaza corners
  [16.6, 5.6], [16.6, 7.6], [20.4, 7.6],
  // street trees along the main road
  [2.5, 8.5], [6.5, 8.5], [10.5, 8.5], [23.5, 8.5], [26.5, 8.5],
  [2.5, 11.5], [6.5, 11.5], [10.5, 11.5], [17.5, 11.5], [21.5, 11.5], [25.5, 11.5],
  // NW gardens
  [4.5, 4.5], [8.5, 4.5], [12.5, 2.5], [12.5, 6.5],
];

const LAMPS = [
  [4.5, 8.5], [8.5, 11.5], [12.5, 8.5], [15.5, 11.5],
  [19.5, 8.5], [24.5, 11.5], [12.5, 4.5], [15.5, 6.5],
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
function makeGroundCanvas() {
  const c = document.createElement('canvas');
  c.width = VIEW_W; c.height = VIEW_H;
  const g = c.getContext('2d');
  const rnd = mulberry32(20261212);
  const px = (tx, ty, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(tx * TILE, ty * TILE, w * TILE, h * TILE);
  };

  // base grass with subtle checker + noise
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    px(x, y, 1, 1, (x + y) % 2 ? '#79c25f' : '#74ba58');
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,60,0,0.06)';
    g.fillRect(rnd() * VIEW_W, rnd() * VIEW_H, 3, 3);
  }

  // park + paths + pond
  px(PARK.x, PARK.y, PARK.w, PARK.h, '#5da84c');
  px(PARK.x, 15, PARK.w, 1, '#e6d7b8');
  px(4, PARK.y, 1, PARK.h, '#e6d7b8');
  g.fillStyle = '#8fd0ee';
  g.beginPath(); g.ellipse(POND.x * TILE, POND.y * TILE, POND.rx * TILE + 4, POND.ry * TILE + 4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4aa3d8';
  g.beginPath(); g.ellipse(POND.x * TILE, POND.y * TILE, POND.rx * TILE, POND.ry * TILE, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath(); g.ellipse((POND.x - 0.7) * TILE, (POND.y - 0.4) * TILE, 26, 9, -0.4, 0, Math.PI * 2); g.fill();

  // plaza tiles
  for (let y = PLAZA.y; y < PLAZA.y + PLAZA.h; y++) {
    for (let x = PLAZA.x; x < PLAZA.x + PLAZA.w; x++) {
      px(x, y, 1, 1, (x + y) % 2 ? '#e3d5b8' : '#d9c8a6');
    }
  }

  // building plots
  for (const b of BUILDINGS) px(b.x, b.y, b.w, b.h, '#d8cfc0');

  // sidewalks
  px(0, 8, W, 1, '#cfc8bd'); px(0, 11, W, 1, '#cfc8bd');
  px(12, 0, 1, H, '#cfc8bd'); px(15, 0, 1, H, '#cfc8bd');
  g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1;
  for (let x = 0; x <= W; x++) {
    g.beginPath(); g.moveTo(x * TILE, 8 * TILE); g.lineTo(x * TILE, 9 * TILE); g.stroke();
    g.beginPath(); g.moveTo(x * TILE, 11 * TILE); g.lineTo(x * TILE, 12 * TILE); g.stroke();
  }

  // roads
  px(0, 9, W, 2, '#4a4a52');
  px(13, 0, 2, H, '#4a4a52');
  // center dashes
  g.fillStyle = '#f7d154';
  for (let x = 0; x < W; x++) if (x < 12 || x > 15) g.fillRect(x * TILE + 6, 10 * TILE - 2, 20, 4);
  for (let y = 0; y < H; y++) if (y < 8 || y > 11) g.fillRect(14 * TILE - 2, y * TILE + 6, 4, 20);
  // crosswalks around the intersection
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

function makeCharCanvas() {
  const c = document.createElement('canvas');
  c.width = 24; c.height = 36;
  const g = c.getContext('2d');
  const r = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  r(7, 26, 4, 9, '#33415c'); r(13, 26, 4, 9, '#33415c');       // legs
  r(6, 34, 6, 2, '#22262e'); r(12, 34, 6, 2, '#22262e');       // shoes
  r(5, 14, 14, 13, '#1f8a8a');                                  // jacket
  r(10, 14, 4, 13, '#f4f1e6');                                  // shirt
  r(2, 15, 3, 10, '#1f8a8a'); r(19, 15, 3, 10, '#1f8a8a');     // arms
  r(2, 25, 3, 3, '#f2c49b'); r(19, 25, 3, 3, '#f2c49b');       // hands
  r(6, 3, 12, 11, '#f2c49b');                                   // head
  r(5, 0, 14, 6, '#4a3226');                                    // hair
  r(5, 5, 2, 6, '#4a3226'); r(17, 5, 2, 6, '#4a3226');
  r(9, 8, 2, 3, '#26313d'); r(14, 8, 2, 3, '#26313d');         // eyes
  return c;
}

class TownScene extends Phaser.Scene {
  constructor() { super('town'); }

  create() {
    this.textures.addCanvas('ground', makeGroundCanvas());
    this.textures.addCanvas('wall', makeWallCanvas());
    this.textures.addCanvas('clock', makeClockCanvas());
    this.textures.addCanvas('char', makeCharCanvas());
    const white = document.createElement('canvas');
    white.width = 4; white.height = 4;
    const wg = white.getContext('2d');
    wg.fillStyle = '#ffffff'; wg.fillRect(0, 0, 4, 4);
    this.textures.addCanvas('white', white);

    this.charPos = { x: FOUNTAIN.x, y: FOUNTAIN.y + 1.6 };
    this.moveTarget = null;

    this.build2D();
    this.build3D();
    this.bindInput();

    const start = new URLSearchParams(location.search).get('view');
    this.setView(start === '3d' ? '3d' : '2d');
  }

  build2D() {
    this.layer2d = this.add.container(0, 0);
    const ground = this.add.image(0, 0, 'ground').setOrigin(0, 0);
    this.layer2d.add(ground);

    const g = this.add.graphics();
    this.layer2d.add(g);
    const shade = (color, f) => {
      const c = Phaser.Display.Color.IntegerToColor(color);
      return Phaser.Display.Color.GetColor(
        Math.min(255, c.red * f), Math.min(255, c.green * f), Math.min(255, c.blue * f));
    };

    // torii (top-down marks)
    g.fillStyle(0xc73e2c, 1);
    g.fillRect((TORII.x - 0.85) * TILE, (TORII.y - 0.12) * TILE, 1.7 * TILE, 7);
    g.fillRect((TORII.x - 0.62) * TILE, (TORII.y + 0.28) * TILE, 1.24 * TILE, 5);

    for (const b of BUILDINGS) {
      const x = b.x * TILE, y = b.y * TILE, w = b.w * TILE, h = b.h * TILE;
      g.fillStyle(0x000000, 0.20);
      g.fillRect(x + 5, y + 7, w, h);
      // front wall strip
      g.fillStyle(b.wall, 1);
      g.fillRect(x, y + h - 8, w, 8);
      g.fillStyle(0x2c3e50, 0.85);
      for (let i = 0; i < b.w * 2; i++) g.fillRect(x + 6 + i * 15, y + h - 6, 7, 5);
      // roof
      g.fillStyle(b.roof, 1);
      g.fillRect(x - 2, y - 2, w + 4, h - 4);
      g.fillStyle(shade(b.roof, 1.18), 1);
      g.fillRect(x + 4, y + 3, w - 8, h - 14);
      if (b.type === 'pyramid') {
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
        g.fillRect(x + w * 0.62, y + h * 0.2, 14, 10); // rooftop unit
      }
      if (b.clock) {
        g.fillStyle(0xfdfaf0, 1);
        g.fillCircle(x + w / 2, y + h / 2 - 2, 9);
        g.lineStyle(2, 0x37506b, 1);
        g.strokeCircle(x + w / 2, y + h / 2 - 2, 9);
      }
    }

    // fountain
    g.fillStyle(0x9aa5ad, 1);
    g.fillCircle(FOUNTAIN.x * TILE, FOUNTAIN.y * TILE, 26);
    g.fillStyle(0x4aa3d8, 1);
    g.fillCircle(FOUNTAIN.x * TILE, FOUNTAIN.y * TILE, 20);
    g.fillStyle(0xbfe6f7, 1);
    g.fillCircle(FOUNTAIN.x * TILE, FOUNTAIN.y * TILE, 7);

    // trees
    const rnd = mulberry32(777);
    for (const [tx, ty] of TREES) {
      const x = tx * TILE, y = ty * TILE;
      g.fillStyle(0x000000, 0.18);
      g.fillEllipse(x + 4, y + 6, 30, 16);
      g.fillStyle(0x2e7d32, 1); g.fillCircle(x, y, 15);
      g.fillStyle(0x43a047, 1); g.fillCircle(x - 5, y - 5, 11);
      g.fillStyle(0x66bb6a, 1); g.fillCircle(x + 4, y - 8, 8);
      if (rnd() > 0.6) { g.fillStyle(0xf8bbd0, 1); g.fillCircle(x + 6, y + 3, 4); }
    }
    // lamps
    for (const [tx, ty] of LAMPS) {
      g.fillStyle(0x37474f, 1); g.fillCircle(tx * TILE, ty * TILE, 3);
      g.fillStyle(0xfff3c4, 1); g.fillCircle(tx * TILE, ty * TILE, 2);
    }

    const label = (x, y, text) => {
      const t = this.add.text(x * TILE, y * TILE, text, {
        fontFamily: 'sans-serif', fontSize: '13px', color: '#26313d',
        backgroundColor: 'rgba(255,255,255,0.72)', padding: { x: 5, y: 2 },
      }).setOrigin(0.5, 0.5);
      this.layer2d.add(t);
    };
    label(18.5, 4.55, '時計塔広場');
    label(4.5, 12.55, '公園');
    label(10.5, 18.55, '神社');
    label(21.5, 15.5, '商店街');

    this.char2d = this.add.image(this.charPos.x * TILE, this.charPos.y * TILE, 'char')
      .setOrigin(0.5, 0.92).setScale(1.15);
    this.layer2d.add(this.char2d);
  }

  build3D() {
    const world = this.add.world3D(VIEW_W / 2, VIEW_H / 2, VIEW_W, VIEW_H);
    this.world = world;
    world.setBackgroundColor(0x9fd4f0);
    world.setAmbientColor(0x8a97a5);
    world.setDirectionalLight(-0.45, -1, -0.3, 0xffffff, 0.85);
    world.setFog(0x9fd4f0, 120, 220);
    world.setShadows(72, 1024, 0.38);

    world.addPlane(0, 0, 0, W * T3, H * T3, 'ground');

    // pond surface
    const pond = world.addCylinder(wx(POND.x), 0.07, wz(POND.y), POND.rx * T3, 0.14, 'white');
    pond.setTint(0x4aa3d8); pond.setScale(1, 1, POND.ry / POND.rx);

    for (const b of BUILDINGS) {
      const cx = wx(b.x + b.w / 2), cz = wz(b.y + b.h / 2);
      const bw = b.w * T3 - 0.18, bd = b.h * T3 - 0.18;
      const body = world.addBox(cx, b.height / 2, cz, bw, b.height, bd, b.clock ? 'clock' : 'wall');
      body.setTint(b.wall);
      body.setCastShadow(true);
      if (b.clock) body.setTextureRepeat(1, 1);
      else body.setTextureRepeat(Math.max(1, Math.round(b.w)), Math.max(1, Math.round(b.height / 4)));
      if (b.type === 'pyramid') {
        const roofH = Math.min(2.4, 0.9 + Math.min(b.w, b.h) * 0.55);
        const roof = world.addCone(cx, b.height + roofH / 2, cz, (bw / 2) * Math.SQRT2 + 0.18, roofH, 'white', undefined, 4);
        roof.setTint(b.roof);
        roof.setRotation(0, Math.PI / 4, 0);
        roof.setScale(1, 1, bd / bw);
      } else {
        const slab = world.addBox(cx, b.height + 0.14, cz, bw + 0.28, 0.28, bd + 0.28, 'white');
        slab.setTint(b.roof);
        const unit = world.addBox(cx + bw * 0.22, b.height + 0.55, cz - bd * 0.18, 1.1, 0.55, 0.9, 'white');
        unit.setTint(0x9aa5ad);
      }
    }

    // fountain
    const fx = wx(FOUNTAIN.x), fz = wz(FOUNTAIN.y);
    const basin = world.addCylinder(fx, 0.3, fz, 1.7, 0.6, 'white'); basin.setTint(0x9aa5ad);
    const water = world.addCylinder(fx, 0.58, fz, 1.45, 0.12, 'white'); water.setTint(0x4aa3d8);
    const pillar = world.addCylinder(fx, 1.0, fz, 0.22, 1.4, 'white'); pillar.setTint(0xb8c2ca);
    const orb = world.addSphere(fx, 1.95, fz, 0.42, 'white'); orb.setTint(0xbfe6f7);

    // torii
    const tx = wx(TORII.x), tz = wz(TORII.y);
    for (const dx of [-1.5, 1.5]) {
      const post = world.addCylinder(tx + dx, 1.5, tz, 0.2, 3.0, 'white');
      post.setTint(0xc73e2c);
    }
    const beam1 = world.addBox(tx, 3.15, tz, 4.4, 0.34, 0.42, 'white'); beam1.setTint(0xc73e2c);
    const beam2 = world.addBox(tx, 2.45, tz, 3.6, 0.26, 0.36, 'white'); beam2.setTint(0xc73e2c);

    // trees
    const greens = [0x2e7d32, 0x43a047, 0x388e3c, 0x558b2f];
    const rnd = mulberry32(4242);
    for (const [ttx, tty] of TREES) {
      const x = wx(ttx), z = wz(tty);
      const trunk = world.addCylinder(x, 0.55, z, 0.16, 1.1, 'white');
      trunk.setTint(0x6d4c41);
      const crown = world.addSphere(x, 1.95, z, 1.05, 'white');
      crown.setTint(greens[Math.floor(rnd() * greens.length)]);
      crown.setCastShadow(true);
      const crown2 = world.addSphere(x + 0.45, 2.55, z - 0.3, 0.68, 'white');
      crown2.setTint(greens[Math.floor(rnd() * greens.length)]);
    }

    // lamps
    for (const [ltx, lty] of LAMPS) {
      const pole = world.addCylinder(wx(ltx), 1.15, wz(lty), 0.08, 2.3, 'white');
      pole.setTint(0x37474f);
      const head = world.addSphere(wx(ltx), 2.45, wz(lty), 0.26, 'white');
      head.setTint(0xfff3c4);
    }

    // character billboard
    this.char3d = world.addBillboard(wx(this.charPos.x), 1.0, wz(this.charPos.y), 'char');
    this.char3d.setSize(1.15, 1.72);
    this.char3d.setOrigin(0.5, 0.92);

    world.camera.setPosition(20, 30, 34);
    world.camera.lookAt(0, 0, 0);
    this.orbit = world.createOrbitControl({
      target: { x: 0, y: 0, z: 0 },
      minPitch: 0.18, maxPitch: 1.35,
      minDistance: 20, maxDistance: 110,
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
  }

  setView(view) {
    this.view = view;
    this.layer2d.setVisible(view === '2d');
    this.world.setVisible(view === '3d');
    document.getElementById('btn2d').classList.toggle('active', view === '2d');
    document.getElementById('btn3d').classList.toggle('active', view === '3d');
    document.getElementById('hint').textContent = view === '2d'
      ? 'タップ／WASD・矢印キーで移動'
      : 'ドラッグで回転・ホイールでズーム／WASDで移動';
  }

  collides(x, y) {
    if (x < 0.4 || y < 0.4 || x > W - 0.4 || y > H - 0.4) return true;
    for (const b of BUILDINGS) {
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
    const speed = 4.2; // tiles per second
    let vx = 0, vy = 0;
    const k = this.keys;
    if (k.A.isDown || k.LEFT.isDown) vx -= 1;
    if (k.D.isDown || k.RIGHT.isDown) vx += 1;
    if (k.W.isDown || k.UP.isDown) vy -= 1;
    if (k.S.isDown || k.DOWN.isDown) vy += 1;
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
    if (vx && !this.collides(this.charPos.x + vx, this.charPos.y)) this.charPos.x += vx;
    if (vy && !this.collides(this.charPos.x, this.charPos.y + vy)) this.charPos.y += vy;

    this.char2d.setPosition(this.charPos.x * TILE, this.charPos.y * TILE);
    this.char3d.setPosition(wx(this.charPos.x), 1.0, wz(this.charPos.y));
  }
}

new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: VIEW_W,
  height: VIEW_H,
  backgroundColor: '#9fd4f0',
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [TownScene],
});
