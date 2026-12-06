// キーボード + タッチ十字キーの入力。DOMが無い環境（Nodeテスト）では無効化される。
export class Input {
  constructor() {
    this.keys = new Set();
    this.dpad = { x: 0, y: 0 };
    this.actionQueued = false;
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') this.actionQueued = true;
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
    }
  }

  // 十字キーのボタン要素を束ねる。data-dir="up|down|left|right" を持つ要素を探す。
  bindDpad(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    for (const [name, [dx, dy]] of Object.entries(dirs)) {
      const el = root.querySelector(`[data-dir="${name}"]`);
      if (!el) continue;
      const press = (e) => { e.preventDefault(); this.dpad = { x: dx, y: dy }; };
      const release = (e) => { e.preventDefault(); this.dpad = { x: 0, y: 0 }; };
      el.addEventListener('pointerdown', press);
      el.addEventListener('pointerup', release);
      el.addEventListener('pointerleave', release);
      el.addEventListener('pointercancel', release);
    }
  }

  // 調べる・話すアクション（Eキー／Enter／ボタン）が押されたら true を1回だけ返す。
  consumeAction() {
    if (!this.actionQueued) return false;
    this.actionQueued = false;
    return true;
  }

  // 正規化された移動ベクトル {x, y}。キーボードと十字キーを合成する。
  dir() {
    let x = 0;
    let y = 0;
    const k = this.keys;
    if (k.has('a') || k.has('A') || k.has('ArrowLeft')) x -= 1;
    if (k.has('d') || k.has('D') || k.has('ArrowRight')) x += 1;
    if (k.has('w') || k.has('W') || k.has('ArrowUp')) y -= 1;
    if (k.has('s') || k.has('S') || k.has('ArrowDown')) y += 1;
    x += this.dpad.x;
    y += this.dpad.y;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
  }
}
