// 軽量パーティクル（外部ライブラリなし）。
// ロビー：桜の花びら・シャンデリアのきらめき・光の中のほこり
// シーサイド：波しぶき・海のきらめき
// 夜：蛍（広場・シーサイド）、行灯のまわりのほこり
// 描画は renderer が行う。ここは位置と寿命だけを管理する。
const TAU = Math.PI * 2;

export class Particles {
  constructor() {
    this.list = [];
    this.spawnAcc = 0;
    this.context = '';
  }

  reset(mapId, time) {
    this.list = [];
    this.spawnAcc = 0;
    this.context = `${mapId}:${time}`;
  }

  update(dt, map, style, time, clock) {
    if (!map) return;
    const max = 60;
    const W = map.cols * 32;
    const H = map.rows * 32;
    // スポーン間隔（秒あたりの個数）
    let rate = 0;
    let kinds = [];
    if (map.id === 'grand-hotel-lobby') {
      rate = time === 'night' ? 2 : 5;
      kinds = ['petal', 'dust', 'sparkle'];
    } else if (map.id === 'seaside') {
      rate = 8;
      kinds = ['spray', 'sparkle'];
      if (time === 'night') kinds.push('firefly');
    } else {
      rate = time === 'night' ? 5 : 2;
      kinds = time === 'night' ? ['firefly', 'dust'] : ['dust'];
    }
    this.spawnAcc += rate * dt;
    while (this.spawnAcc >= 1 && this.list.length < max) {
      this.spawnAcc -= 1;
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      this.list.push(this.spawnOne(kind, map, W, H));
    }
    for (const p of this.list) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'petal') p.sway += dt * 2;
      if (p.kind === 'firefly') {
        p.vx += (Math.random() - 0.5) * 20 * dt;
        p.vy += (Math.random() - 0.5) * 20 * dt;
      }
      if (p.kind === 'sparkle') p.tw = clock * 4 + p.seed;
    }
    this.list = this.list.filter((p) => p.life > 0 && p.y < H + 20 && p.x > -20 && p.x < W + 20);
  }

  spawnOne(kind, map, W, H) {
    const base = { kind, life: 4 + Math.random() * 4, maxLife: 8, seed: Math.random() * TAU, sway: 0, tw: 0 };
    if (kind === 'petal') {
      return { ...base, x: Math.random() * W, y: -8, vx: -6 + Math.random() * 4, vy: 12 + Math.random() * 10, size: 2 + Math.random() * 2 };
    }
    if (kind === 'dust') {
      // シャンデリア（ロビー中央上）や行灯のまわりを漂う
      const cx = map.id === 'grand-hotel-lobby' ? W / 2 : W * (0.2 + Math.random() * 0.6);
      return { ...base, x: cx + (Math.random() - 0.5) * 160, y: 40 + Math.random() * 120, vx: (Math.random() - 0.5) * 4, vy: 2 + Math.random() * 3, size: 1 + Math.random() * 1.5, life: 6 + Math.random() * 4 };
    }
    if (kind === 'sparkle') {
      const cx = map.id === 'grand-hotel-lobby' ? W / 2 : W * Math.random();
      const cy = map.id === 'grand-hotel-lobby' ? 24 : H * Math.random() * 0.4;
      return { ...base, x: cx + (Math.random() - 0.5) * 90, y: cy + (Math.random() - 0.5) * 30, vx: 0, vy: 0, size: 1.5 + Math.random() * 1.5, life: 1.5 + Math.random() * 2 };
    }
    if (kind === 'spray') {
      // 海と砂浜の境目あたり
      return { ...base, x: Math.random() * W, y: 3.4 * 32 + Math.random() * 8, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 10, size: 1.5 + Math.random() * 1.5, life: 1 + Math.random() * 1.2 };
    }
    // firefly
    return { ...base, x: Math.random() * W, y: 60 + Math.random() * (H - 120), vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 8, size: 2, life: 5 + Math.random() * 4 };
  }
}
