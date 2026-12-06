import Phaser from 'phaser';
import streetData from '../../maps/street.json';
import { Navigation, advance } from '../navigation.ts';
import { generateTextures } from '../textures.ts';
import { element, failure, message } from '../ui.ts';
import type { Actor, Light, Point, StreetMap } from '../types.ts';

type TimeMode = 'day' | 'evening' | 'night';

interface Npc {
  actor: Actor;
  path: Point[];
  wait: number;
  stand: string;
  walk: string;
  image: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
}

const MODES: Record<TimeMode, { ev: number; nt: number; period: string; time: string }> = {
  day: { ev: 0, nt: 0, period: 'THE SHOPPING STREET', time: '15:24' },
  evening: { ev: 1, nt: 0, period: 'THE GOLDEN HOUR', time: '18:42' },
  night: { ev: 0, nt: 1, period: 'THE QUIET HOURS', time: '21:07' },
};

export class StreetScene extends Phaser.Scene {
  readonly map: StreetMap = streetData;
  private navigation = new Navigation(this.map);
  private actor: Actor = { ...this.map.spawn, facing: 1, walkTime: 0 };
  private path: Point[] = [];
  private player!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Image;
  private eveningImg!: Phaser.GameObjects.Image;
  private nightImg!: Phaser.GameObjects.Image;
  private target!: Phaser.GameObjects.Ellipse;
  private debug!: Phaser.GameObjects.Graphics;
  private furniture: Phaser.GameObjects.Image[] = [];
  private glowLights: { image: Phaser.GameObjects.Image; light: Light }[] = [];
  private npcs: Npc[] = [];
  private mode: TimeMode = 'day';
  private ev = 0;
  private nt = 0;
  private elapsed = 0;
  private showDebug = false;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private cleanup: (() => void)[] = [];

  constructor() { super('Street'); }

  create(): void {
    if (this.game.renderer.type !== Phaser.WEBGL) {
      failure('WebGLを利用できません。Chromeの設定を確認して再読み込みしてください。');
      this.scene.pause();
      return;
    }
    try {
      generateTextures(this);
    } catch (error) {
      console.error(error);
      failure('絵を描けませんでした。再読み込みしてください。');
      return;
    }
    for (const key of ['bg-day', 'bg-evening', 'bg-night', 'player', 'glow', 'shadow']) {
      if (!this.textures.exists(key)) { failure('素材が足りません。再読み込みしてください。'); return; }
    }
    this.cameras.main.setRoundPixels(true);
    // Three procedural background paintings, crossfaded by time of day.
    this.add.image(0, 0, 'bg-day').setOrigin(0).setDepth(-20);
    this.eveningImg = this.add.image(0, 0, 'bg-evening').setOrigin(0).setDepth(-19).setAlpha(0);
    this.nightImg = this.add.image(0, 0, 'bg-night').setOrigin(0).setDepth(-18).setAlpha(0);
    this.shadow = this.add.image(this.actor.x, this.actor.y, 'shadow').setDepth(-1);
    this.target = this.add.ellipse(0, 0, 14, 6).setStrokeStyle(1, 0xead7ad, .75).setDepth(0).setVisible(false);
    for (const object of this.map.objects) {
      if (!object.sprite) continue;
      const image = this.add.image(object.x, object.y, object.sprite)
        .setOrigin(.5, 1).setScale(object.scale ?? 1)
        .setDepth(object.ceiling ? 2000 : object.y);
      if (!object.ceiling) this.furniture.push(image);
    }
    this.player = this.add.image(this.actor.x, this.actor.y, 'player').setOrigin(.5, 1).setDepth(this.actor.y);
    // Two strolling NPCs.
    this.npcs = [
      this.makeNpc('npc1', { x: 200, y: 300 }),
      this.makeNpc('npc2', { x: 290, y: 460 }),
    ];
    const lights = [...this.map.lights, ...this.map.objects.flatMap(o => o.light ? [o.light] : [])];
    for (const light of lights) {
      const image = this.add.image(light.x, light.y, 'glow')
        .setDisplaySize(light.r * 2, light.r * 2).setDepth(1500)
        .setBlendMode(Phaser.BlendModes.ADD).setAlpha(light.strength);
      this.glowLights.push({ image, light });
    }
    this.debug = this.add.graphics().setDepth(3000);
    this.input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) => {
      if (Phaser.Math.Distance.Between(pointer.downX, pointer.downY, pointer.x, pointer.y) > 20) return;
      const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      // Inspect first: shop zones and props with a message.
      for (const object of this.map.objects) {
        if (!object.inspect) continue;
        const zone = object.zone ?? object.collision;
        if (!zone) continue;
        if (point.x >= zone.x && point.x <= zone.x + zone.w && point.y >= zone.y && point.y <= zone.y + zone.h) {
          message(object.inspect, 3600);
          return;
        }
      }
      const b = this.map.walkable;
      if (point.x < b.left || point.x > b.right || point.y < b.top || point.y > b.bottom) {
        message('床をタップすると移動できます'); return;
      }
      const path = this.navigation.findPath(this.actor, point);
      if (!path.length) { message('そこへは歩いていけないようです'); return; }
      this.path = path;
      const end = path[path.length - 1];
      this.target.setPosition(end.x, end.y).setVisible(true);
      element('message').classList.add('hidden');
    });
    this.bindUI();
    this.game.canvas.setAttribute('aria-label', '商店街。床をタップすると歩きます。');
    element('loading').hidden = true;
    message('床をタップして、歩いてみましょう', 4800);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup.forEach(fn => fn()); this.cleanup = [];
    });
  }

  private makeNpc(kind: 'npc1' | 'npc2', at: Point): Npc {
    const image = this.add.image(at.x, at.y, kind).setOrigin(.5, 1).setDepth(at.y);
    const shadow = this.add.image(at.x, at.y, 'shadow').setDepth(-1);
    this.furniture.push(image);
    return {
      actor: { ...at, facing: 1, walkTime: 0 },
      path: [], wait: 1 + Math.random() * 2,
      stand: kind, walk: `${kind}Walk`, image, shadow,
    };
  }

  private bindUI(): void {
    const on = (id: string, action: EventListener) => {
      const button = element(id); button.addEventListener('click', action);
      this.cleanup.push(() => button.removeEventListener('click', action));
    };
    on('day', () => this.setTime('day'));
    on('evening', () => this.setTime('evening'));
    on('night', () => this.setTime('night'));
    on('reset', () => {
      Object.assign(this.actor, this.map.spawn, { walkTime: 0 });
      this.path = []; this.target.setVisible(false); message('入口に戻りました');
    });
    on('capture', () => this.capture());
    const checkbox = element<HTMLInputElement>('debug');
    const toggle = () => { this.showDebug = checkbox.checked; this.drawDebug(); };
    checkbox.addEventListener('change', toggle);
    this.cleanup.push(() => checkbox.removeEventListener('change', toggle));
  }

  private setTime(mode: TimeMode): void {
    this.mode = mode;
    for (const id of ['day', 'evening', 'night'] as const) {
      element(id).classList.toggle('active', id === mode);
      element(id).setAttribute('aria-pressed', String(id === mode));
    }
    element('period').textContent = MODES[mode].period;
    element('time').textContent = MODES[mode].time;
  }

  private capture(): void {
    // Phaser snapshots after the next actual WebGL render; no preserve-buffer tax.
    this.game.renderer.snapshot(result => {
      if (!(result instanceof HTMLImageElement)) { message('写真を保存できませんでした'); return; }
      const link = document.createElement('a');
      link.download = `shotengai-${this.mode}-${Date.now()}.png`;
      link.href = result.src; link.click(); message('商店街の写真を保存しました');
    });
  }

  private drawDebug(): void {
    this.debug.clear();
    if (!this.showDebug) return;
    this.debug.lineStyle(1, 0xff829b, .8).fillStyle(0xff5577, .15);
    for (const object of this.map.objects) {
      const b = object.collision;
      if (b) { this.debug.fillRect(b.x, b.y, b.w, b.h); this.debug.strokeRect(b.x, b.y, b.w, b.h); }
      if (object.zone) {
        const z = object.zone;
        this.debug.lineStyle(1, 0x7ec8e7, .6).strokeRect(z.x, z.y, z.w, z.h);
      }
    }
    this.debug.lineStyle(1, 0x7ee7c8).beginPath().moveTo(this.actor.x, this.actor.y);
    for (const point of this.path) this.debug.lineTo(point.x, point.y);
    this.debug.strokePath().strokeCircle(this.actor.x, this.actor.y, this.map.player.collisionRadius);
  }

  private updateNpc(npc: Npc, dt: number): void {
    if (!npc.path.length) {
      npc.wait -= dt;
      if (npc.wait > 0) return;
      const b = this.map.walkable;
      const to = {
        x: b.left + 10 + Math.random() * (b.right - b.left - 20),
        y: b.top + 10 + Math.random() * (b.bottom - b.top - 20),
      };
      const path = this.navigation.findPath(npc.actor, to);
      if (path.length) npc.path = path;
      npc.wait = 1 + Math.random() * 2;
      return;
    }
    advance(npc.actor, npc.path, dt, this.navigation, 55);
    const walking = npc.path.length > 0;
    const frame = walking ? npc.walk : npc.stand;
    if (npc.image.texture.key !== frame) npc.image.setTexture(frame);
    npc.image.setFlipX(walking && npc.actor.facing < 0);
    const bob = !this.reduced && walking ? Math.abs(Math.sin(npc.actor.walkTime * 15)) : 0;
    npc.image.setPosition(Math.round(npc.actor.x), Math.round(npc.actor.y - bob)).setDepth(npc.actor.y);
    npc.shadow.setPosition(Math.round(npc.actor.x + 2), Math.round(npc.actor.y + 1));
  }

  update(_time: number, delta: number): void {
    if (!this.player) return;
    const dt = Math.min(delta / 1000, .05); this.elapsed += dt;
    advance(this.actor, this.path, dt, this.navigation, this.map.player.speed);
    const walking = this.path.length > 0;
    const frame = walking ? 'playerWalk' : 'player';
    if (this.player.texture.key !== frame) this.player.setTexture(frame);
    // Both poses share a 48x64 frame and the same bottom-center foot anchor.
    this.player.setFlipX(walking && this.actor.facing < 0);
    const bob = !this.reduced && walking ? Math.abs(Math.sin(this.actor.walkTime * 15)) : 0;
    this.player.setPosition(Math.round(this.actor.x), Math.round(this.actor.y - bob)).setDepth(this.actor.y);
    this.shadow.setPosition(Math.round(this.actor.x + 2), Math.round(this.actor.y + 1));
    this.target.setVisible(walking);
    this.target.setScale(this.reduced ? 1 : 1 + Math.sin(this.elapsed * 4) * .12);
    const target = MODES[this.mode];
    const rate = this.reduced ? 1 : Math.min(1, dt * 3.5);
    this.ev = Phaser.Math.Linear(this.ev, target.ev, rate);
    this.nt = Phaser.Math.Linear(this.nt, target.nt, rate);
    if (Math.abs(this.ev - target.ev) < .001) this.ev = target.ev;
    if (Math.abs(this.nt - target.nt) < .001) this.nt = target.nt;
    this.eveningImg.setAlpha(this.ev * (1 - this.nt));
    this.nightImg.setAlpha(this.nt);
    const color = Phaser.Display.Color.GetColor(
      Math.round(255 - this.nt * 60),
      Math.round(255 - this.ev * 20 - this.nt * 45),
      Math.round(255 - this.ev * 60 - this.nt * 20),
    );
    for (const image of this.furniture) image.setTint(color);
    this.player.setTint(color);
    for (let i = 0; i < this.glowLights.length; i++) {
      const { image, light } = this.glowLights[i];
      const flicker = this.reduced ? 1 : 1 + Math.sin(this.elapsed * 1.9 + i * 2.7) * .025;
      image.setAlpha(light.strength * (.35 + this.ev * .35 + this.nt * .5) * flicker);
    }
    for (const npc of this.npcs) this.updateNpc(npc, dt);
    this.drawDebug();
  }

  info(): string {
    return `Phaser ${Phaser.VERSION} · WebGL\n内部解像度      ${this.map.width} × ${this.map.height}\nタイル          ${this.map.tileSize} × ${this.map.tileSize}\nオブジェクト数   ${this.children.length}\n背景            手続き生成 × 3\n時間帯          ${this.mode}\n座標            ${this.actor.x.toFixed(0)}, ${this.actor.y.toFixed(0)}\n残り経路        ${this.path.length} points`;
  }
}
