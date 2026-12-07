# ゲームエンジンと画面の約束事

中の仕組み（エンジン）と画面（UI）を別々に作るための約束事です。
**エンジン側：Claude**（`src/engine/`）、**画面側：Codex**（メニュー・デバッグメニュー・会話ウィンドウ・持ち物画面）を想定しています。

この資料に書いた関数と変更通知の形は、両方の合意なしに変えません。追加はOKです。

## 担当とファイル

| 担当 | ファイル | 中身 |
|---|---|---|
| エンジン（Claude） | `src/engine/*` | 状態管理、アイテム一覧、会話の仕組み（予定） |
| 画面（Codex） | `index.html`、`style.css`、`src/ui/*`（新設）、メニュー関係の CSS | 右上メニュー、デバッグメニュー、持ち物・お金の画面、会話ウィンドウ |
| 両方 | `src/main.js` | **つなぎ込みの最小限だけ**。大きな処理は各自のファイルに置き、main.js からは呼ぶだけにする |

- PR は小さく分けて、こまめに main を取り込む
- 画面側は保存データ（localStorage）を直接読み書きしない。必ず下の `gameState` を通す

## 状態管理：`gameState`

`src/main.js` で1つだけ作ります。

```js
import {createGameState} from './engine/game-state.js';
const gameState=createGameState({storage:localStorage});
```

保存先は `localStorage` の `konetsuchi.save.v1`（JSON）です。変更のたびに自動保存します。

### フラグ（ストーリーの進み具合など）

```js
gameState.flags.get(name, fallback)   // 値。なければ fallback
gameState.flags.has(name)             // 立っているか（false は「立っていない」扱い）
gameState.flags.set(name, value=true) // 変わったら true
gameState.flags.clear(name)           // 消したら true
gameState.flags.all()                 // {名前: 値} のコピー（デバッグ表示用）
```

- 名前：小文字英数字を `.` か `-` でつなぐ（例：`story.lost-mitten.step`、`home.coat`）。それ以外は例外になる
- 値：`true/false`、数値、200文字までの文字列
- 先頭の区切りで分類する：

| 先頭 | 用途 | 例 |
|---|---|---|
| `story.` | 本筋・短編の進み具合 | `story.lost-mitten.step` = 0〜3（予定） |
| `home.` | 自宅 | `home.coat` = `'teal'`、`home.pocket-money` = true |
| `met.` | 人物に会った | `met.keeper` = true（予定） |
| `talk.` | 会話の既読・分岐 | `talk.keeper.intro` = true（予定） |
| `debug.` | デバッグ用。本番の分岐には使わない | |

### お金

```js
gameState.wallet.yen              // 所持金（0〜999,999 の整数）
gameState.wallet.canAfford(n)
gameState.wallet.earn(n, reason)  // 増やす。上限で頭打ち
gameState.wallet.spend(n, reason) // 足りなければ false（減らない）
gameState.wallet.set(n, reason)   // デバッグメニュー専用：所持金をそのまま変える
```

`n` は1以上の整数です。それ以外は何もせず `false` を返します。

### 持ち物

```js
gameState.inventory.list()        // [{id, count, item}]。item はアイテム一覧の中身
gameState.inventory.count(id)
gameState.inventory.has(id, n=1)
gameState.inventory.room(id)      // あと何個持てるか
gameState.inventory.add(id, n=1)  // 一覧にない、持ちきれない → false
gameState.inventory.remove(id, n=1)
```

### 買い物

```js
gameState.purchase(id, {price, count=1})
// → {ok:true, spent} か {ok:false, reason}
// reason: 'yen'（お金が足りない） 'full'（持ちきれない）
//         'not-for-sale'（売り物ではない） 'unknown'（一覧にない）
//         'invalid-count'（個数が1以上の整数ではない）
```

支払いと受け取りは必ず一緒に起きます。片方だけ起きることはありません。`price` を省くとアイテム一覧の値段を使います。

### まとめて変える

```js
gameState.batch(() => { ...いくつかの変更... })
```

- 保存は最後に1回、変更の通知も最後にまとめて送る
- 中で例外が起きたり `false` を返したりしたら、その batch の変更はすべて元に戻る

会話の結果（「お金を払ってアイテムをもらい、フラグを立てる」など）はこれでまとめます。

### 変更の通知（画面の更新に使う）

```js
const off = gameState.subscribe((change, state) => { ... });
off(); // 通知をやめる
```

`change` は次のどれかです。

| type | 中身 |
|---|---|
| `'flag'` | `{name, value, previous}`（消したときは `value: undefined`） |
| `'wallet'` | `{yen, delta, reason}` |
| `'inventory'` | `{id, count, delta}` |
| `'load'` | デバッグの読み込み。全部描き直す |
| `'reset'` | デバッグのリセット。全部描き直す |

通知を受け取る側で例外が起きても、ゲームは止まりません（コンソールに出るだけです）。

### デバッグメニュー用

```js
gameState.snapshot()   // 今の保存内容のコピー {version, yen, items, flags}
gameState.load(obj)    // 書き出したものを読み込む。不正な値は捨てる
gameState.reset()      // 最初から
```

URL に `debug` があるとき（例：`?debug=1`）は、コンソールから `window.konetsuchi.state` と `window.konetsuchi.items` に触れます。デバッグメニューもこれを使って構いません。

## アイテム一覧：`src/engine/items.js`

```js
{id:'milk', name:'びんの牛乳', kind:'food', price:150, max:9, note:'…'}
```

| 項目 | 意味 |
|---|---|
| `id` | 保存に使う。**名前を変えない**（変えたいときは新しい id を作る） |
| `kind` | `'food'`、`'souvenir'`、`'key'`（物語のアイテム。売り物にしない） |
| `price` | 店の値段（円）。売り物でなければ `null`。今の値段は仮 |
| `max` | 持てる数 |

アイコン画像などの見た目は画面側で、`id` をキーにして持ってください（例：`src/ui/item-art.js`）。

## 会話の仕組み（予定・下書き）

②でエンジン側が作ります。画面側は、次の形を表示できる会話ウィンドウを先に作れます。

```js
// エンジンが返す「1つの場面」
{
  speaker: {id:'keeper', name:'番台のおじいさん', portrait:'./art/…'} | null, // null は地の文
  text: '靴は揃えとけよ。',
  choices: [ {id:'ask', label:'手袋のことを聞く', disabled:false} ], // 空なら「次へ」で進む
  end: false
}
```

```js
const talk = startDialogue('keeper', {state: gameState, room, tone});
talk.current     // 上の場面
talk.next()      // 選択肢がないときに進む
talk.choose(id)  // 選択肢を選ぶ
talk.done        // 終わったら true
```

- 会話の条件（フラグ・持ち物・お金・昼夜）と結果（フラグを立てる・お金・アイテム）はエンジン側で処理する
- 画面側は `current` を表示して `next` か `choose` を呼ぶだけにする
- 変数を差し込んだ文（「{yen}円」など）も、エンジン側で埋めてから渡す

## 今あるフラグ

| フラグ | 値 | 書くところ |
|---|---|---|
| `home.coat` | `'teal'`（ない＝山吹色） | `src/home-life.js` |
| `home.pocket-money` | `true` | `src/home-life.js` |

古い保存データの `konetsuchi.home.v1` は、最初の起動時にここへ引き継ぎます。手袋の話（`konetsuchi.lost-mitten.v1`）などは、会話の仕組みと一緒に②で移します。
