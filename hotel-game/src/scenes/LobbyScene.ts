import Phaser from 'phaser';
import lobbyData from '../../maps/lobby.json';
import { Navigation, advance } from '../navigation.ts';
import { element, failure, message } from '../ui.ts';
import type { Actor, Light, LobbyMap, Point } from '../types.ts';

export class LobbyScene extends Phaser.Scene {
  readonly map: LobbyMap = lobbyData;
  private navigation = new Navigation(this.map);
  private actor: Actor = { ...this.map.spawn, facing: 1, walkTime: 0 };
  private path: Point[] = [];
  private player!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Image;
  private midnight!: Phaser.GameObjects.Image;
  private target!: Phaser.GameObjects.Ellipse;
  private debug!: Phaser.GameObjects.Graphics;
  private furniture: Phaser.GameObjects.Image[] = [];
  private glowLights: { image: Phaser.GameObjects.Image; light: Light }[] = [];
  private night = 0;
  private targetNight = 0;
  private elapsed = 0;
  private showDebug = false;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private cleanup: (() => void)[] = [];

  constructor() { super('Lobby'); }

  preload(): void {
    const root = import.meta.env.BASE_URL + 'assets/';
    this.load.atlas('hotel', root + 'hotel-atlas.png', root + 'hotel-atlas.json');
    this.load.image('evening', root + 'lobby-evening.png');
    this.load.image('midnight', root + 'lobby-midnight.png');
    this.load.image('glow', root + 'glow.png');
    this.load.image('shadow', root + 'player-shadow.png');
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      failure('素材を読み込めませんでした。再読み込みしてください。');
    });
  }

  create(): void {
    if (this.game.renderer.type !== Phaser.WEBGL) {
      failure('WebGLを利用できません。Chromeの設定を確認して再読み込みしてください。');
      this.scene.pause();
      return;
    }
    for (const key of ['hotel', 'evening', 'midnight', 'glow', 'shadow']) {
      if (!this.textures.exists(key)) { failure('素材が足りません。再読み込みしてください。'); return; }
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    this.cameras.main.setRoundPixels(true);
    // Two immutable PNG layers: cached by the Python pipeline, uploaded once.
    this.add.image(0, 0, 'evening').setOrigin(0).setDepth(-20);
    this.midnight = this.add.image(0, 0, 'midnight').setOrigin(0).setDepth(-19).setAlpha(0);
    this.shadow = this.add.image(this.actor.x, this.actor.y, 'shadow').setDepth(-1);
    this.target = this.add.ellipse(0, 0, 14, 6).setStrokeStyle(1, 0xead7ad, .75).setDepth(0).setVisible(false);
    for (const object of this.map.objects) {
      if (object.static) continue;
      const image = this.add.image(object.x, object.y, 'hotel', object.sprite)
        .setOrigin(.5, 1).setScale(object.scale ?? 1)
        .setDepth(object.ceiling ? 2000 : object.y);
      if (!object.ceiling) this.furniture.push(image);

    }
    this.player = this.add.image(this.actor.x, this.actor.y, 'hotel', 'guest').setOrigin(.5, 1).setDepth(this.actor.y);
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
    this.game.canvas.setAttribute('aria-label', 'ホテルロビー。床をタップすると歩きます。');
    element('loading').hidden = true;
    message('床をタップして、歩いてみましょう', 4800);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.cleanup.forEach(fn => fn()); this.cleanup = [];
    });
  }

  private bindUI(): void {
    const on = (id: string, action: EventListener) => {
      const button = element(id); button.addEventListener('click', action);
      this.cleanup.push(() => button.removeEventListener('click', action));
    };
    on('evening', () => this.setTime(false));
    on('night', () => this.setTime(true));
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

  private setTime(night: boolean): void {
    this.targetNight = night ? 1 : 0;
    for (const [id, pressed] of [['evening', !night], ['night', night]] as const) {
      element(id).classList.toggle('active', pressed);
      element(id).setAttribute('aria-pressed', String(pressed));
    }
    element('period').textContent = night ? 'THE QUIET HOURS' : 'THE GOLDEN HOUR';
    element('time').textContent = night ? '00:16' : '18:42';
  }

  private capture(): void {
    // Phaser snapshots after the next actual WebGL render; no preserve-buffer tax.
    this.game.renderer.snapshot(result => {
      if (!(result instanceof HTMLImageElement)) { message('写真を保存できませんでした'); return; }
      const link = document.createElement('a');
      link.download = `tokiwa-${this.targetNight ? 'midnight' : 'evening'}-${Date.now()}.png`;
      link.href = result.src; link.click(); message('ロビーの写真を保存しました');
    });
  }

  private drawDebug(): void {
    this.debug.clear();
    if (!this.showDebug) return;
    this.debug.lineStyle(1, 0xff829b, .8).fillStyle(0xff5577, .15);
    for (const object of this.map.objects) {
      const b = object.collision;
      if (b) { this.debug.fillRect(b.x, b.y, b.w, b.h); this.debug.strokeRect(b.x, b.y, b.w, b.h); }
    }
    this.debug.lineStyle(1, 0x7ee7c8).beginPath().moveTo(this.actor.x, this.actor.y);
    for (const point of this.path) this.debug.lineTo(point.x, point.y);
    this.debug.strokePath().strokeCircle(this.actor.x, this.actor.y, this.map.player.collisionRadius);
  }

  update(_time: number, delta: number): void {
    if (!this.player) return;
    const dt = Math.min(delta / 1000, .05); this.elapsed += dt;
    advance(this.actor, this.path, dt, this.navigation, this.map.player.speed);
    const walking = this.path.length > 0;
    const frame = walking ? 'guestWalk' : 'guest';
    if (this.player.frame.name !== frame) this.player.setFrame(frame);
    // All poses share a 48×64 frame and the same bottom-center foot anchor.
    this.player.setFlipX(walking && this.actor.facing < 0);
    const bob = !this.reduced && walking ? Math.abs(Math.sin(this.actor.walkTime * 15)) : 0;
    this.player.setPosition(Math.round(this.actor.x), Math.round(this.actor.y - bob)).setDepth(this.actor.y);
    this.shadow.setPosition(Math.round(this.actor.x + 2), Math.round(this.actor.y + 1));
    this.target.setVisible(walking);
    this.target.setScale(this.reduced ? 1 : 1 + Math.sin(this.elapsed * 4) * .12);
    this.night = this.reduced ? this.targetNight : Phaser.Math.Linear(this.night, this.targetNight, Math.min(1, dt * 3.5));
    if (Math.abs(this.night - this.targetNight) < .001) this.night = this.targetNight;
    this.midnight.setAlpha(this.night);
    const color = Phaser.Display.Color.GetColor(Math.round(255 - this.night * 81), Math.round(255 - this.night * 68), Math.round(255 - this.night * 55));
    for (const image of this.furniture) image.setTint(color);
    this.player.setTint(color);
    for (let i = 0; i < this.glowLights.length; i++) {
      const { image, light } = this.glowLights[i];
      const flicker = this.reduced ? 1 : 1 + Math.sin(this.elapsed * 1.9 + i * 2.7) * .025;
      image.setAlpha(light.strength * (.6 + this.night * .6) * flicker);
    }
    this.drawDebug();
  }

  info(): string {
    return `Phaser ${Phaser.VERSION} · WebGL\n内部解像度      ${this.map.width} × ${this.map.height}\nタイル          ${this.map.tileSize} × ${this.map.tileSize}\nオブジェクト数   ${this.children.length}\n背景キャッシュ   PNG × 2\n座標            ${this.actor.x.toFixed(0)}, ${this.actor.y.toFixed(0)}\n残り経路        ${this.path.length} points`;
  }
}
