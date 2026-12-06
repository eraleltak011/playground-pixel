import Phaser from 'phaser';
import '../style.css';
import street from '../maps/street.json';
import { StreetScene } from './scenes/StreetScene.ts';
import { element, failure } from './ui.ts';

function start(): void {
  const probe = document.createElement('canvas');
  const context = probe.getContext('webgl2') ?? probe.getContext('webgl');
  if (!context) { failure('WebGLを利用できません。Chromeで開き直してください。'); return; }
  context.getExtension('WEBGL_lose_context')?.loseContext();
  const scene = new StreetScene();
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game-host',
    width: street.width, height: street.height,
    backgroundColor: '#202b29',
    pixelArt: true, roundPixels: true,
    render: { antialias: false, antialiasGL: false, autoMobileTextures: true },
    audio: { noAudio: true },
    input: { activePointers: 1 },
    fps: { target: 60, limit: 60 },
    scale: {
      mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH,
      expandParent: false,
    },
    scene: [scene],
  });
  const observer = new ResizeObserver(() => { if (game.isBooted) game.scale.refresh(); });
  observer.observe(element('game-host'));
  game.events.once(Phaser.Core.Events.DESTROY, () => observer.disconnect());
  element('metrics').addEventListener('click', () => {
    const open = element('diagnostics').hidden;
    element('diagnostics').hidden = !open;
    element('metrics').setAttribute('aria-pressed', String(open));
  });
  element('close-debug').addEventListener('click', () => {
    element('diagnostics').hidden = true;
    element('metrics').setAttribute('aria-pressed', 'false');
  });
  // CPU frame submission time; deliberately not labeled GPU render duration.
  let began = 0, windowStart = performance.now(), count = 0, cpu = 0, max = 0;
  game.events.on(Phaser.Core.Events.PRE_STEP, () => { began = performance.now(); });
  game.events.on(Phaser.Core.Events.POST_RENDER, () => {
    const now = performance.now(), cost = now - began;
    cpu += cost; max = Math.max(max, cost); count++;
    if (now - windowStart < 1000) return;
    const fps = Math.round(game.loop.actualFps), mean = cpu / count;
    element('metrics').textContent = `${fps} FPS · ${mean.toFixed(1)} ms`;
    element('stats').textContent = `${scene.info()}\nFPS             ${fps}\nフレームCPU平均  ${mean.toFixed(2)} ms\nフレームCPU最大  ${max.toFixed(2)} ms\n※GPU実行時間は含みません`;
    count = 0; cpu = 0; max = 0; windowStart = now;
  });
  game.events.on(Phaser.Core.Events.RESUME, () => { windowStart = performance.now(); count = 0; cpu = 0; max = 0; });
  window.addEventListener('pagehide', event => { if (!event.persisted) game.destroy(true); });
}
try { start(); } catch (error) {
  console.error(error);
  failure('起動できませんでした。ChromeのWebGL設定を確認して再読み込みしてください。');
}
