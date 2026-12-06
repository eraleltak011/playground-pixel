# ピクセルサンドボックス

マップと画風と触り心地を試すための 2D サンドボックス。ジャンルに限らず、
いろいろなマップ・画風・アセットを切り替えて遊べる基盤。
外部ライブラリなしのバニラ JS + Canvas 2D。画像アセットを使わず、タイルと
スプライトをコードで描く。

このサンドボックスはリポジトリ内の `apps/pixel-sandbox/` にある。
リポジトリの入口（ハブ）はルートの `index.html`。

## 遊び方

```sh
# リポジトリ直下で静的サーバーを立てる（file:// 直開きでも埋め込み
# データのフォールバックで動くが、サーバー経由が確実）
python3 -m http.server 8000
# ブラウザで http://localhost:8000/apps/pixel-sandbox/ を開く
# （http://localhost:8000/ はハブ）
```

- **マップ / 画風 / 時間帯 / 賑わい** を選ぶと、関連アセットが読み込まれて即反映される
- **WASD / 矢印キー**でキャラを移動（スマホは画面下の十字キー）。向き・足踏みのアニメと加減速付き
- 壁・フロント・ソファ・階段・池などは通れない（衝突判定あり）
- NPC がロビーを歩き回り、ときどき立ち止まってふきだしでつぶやく
- フロントや屏風、鯉の池などの前で **Eキー** または「調べる」ボタンを押すと調べられる
- マップが画面より大きいときはカメラがプレイヤーを滑らかに追従する
- 桜の花びら・光のほこり・波しぶき・蛍などのパーティクルが漂う
- プレイヤーの頭上の桜マークが目印

## 品質パスについて（improve/quality-pass-1）

`main` は動く状態を保ち、作り込みは改善ブランチで行う。外部ライブラリは
**使っていない**（意図的な選択）。CDN依存を入れると Pages と `file://`
フォールバックの頑丈さが下がるため、パーティクル・光・歩行アニメは
すべて自前の軽量コード（`src/particles.js` など）で実装している。
リッチ化が必要になったら、フォールバック付きで小さく足す方針。

## 最初のマップ

**グランドホテル・ロビー**（`data/maps/grand-hotel-lobby.json`）
日本に実在しそうな和洋折衷のグランドホテル。フロント、赤絨毯の双子階段、
富士山と桜の屏風、中央の桜の円形モチーフ、ソファセット、盆栽、鯉の池、
エレベーター、障子、行灯、シャンデリアをタイルで表現している。

## ディレクトリ構成

```
index.html              エントリ（設定パネル + キャンバス + 十字キー）
README.md               このファイル
src/
  config.js             設定カタログ（マップ・画風・時間帯・賑わいの一覧と初期値）
  asset-loader.js       設定 → JSON読み込み（fetch、失敗時は埋め込みデータへフォールバック）
  map-utils.js          マップ検証・衝突判定などの純粋ロジック（Nodeでテスト可）
  renderer.js           Canvas 2D描画。画風JSONのパレットだけで描き分ける
  game.js               ゲーム本体（設定適用・移動・NPC・メインループ）
  input.js              キーボード + タッチ十字キー
  embedded-data.js      自動生成のフォールバック用データ（直接編集しない）
data/
  maps/                 マップ定義JSON（タイル文字 + 凡例 + スポーン位置）
    grand-hotel-lobby.json
    seaside.json        プレースホルダ（海辺）
    plaza.json          プレースホルダ（広場）
  styles/               画風定義JSON（パレット + 描画フラグ）
    rich.json           リッチ系：暖かく豪華な金・赤・大理石
    pixel-mother2.json  Mother2風：くっきり輪郭・限られた色数・フラット
tools/
  embed-data.mjs        data/*.json から src/embedded-data.js を生成する
```

## 新しいマップの追加方法

1. `data/maps/<id>.json` を作る。`grand-hotel-lobby.json` をコピーして
   `id`・`tiles`（各行は `cols` 文字）・`legend`・`playerSpawn` を変えるだけ。
   凡例の文字は自由に増やせる。`solid: true` のタイルは通れない。
2. `src/config.js` の `MAPS` に1行追加する。
3. `node tools/embed-data.mjs` を実行して埋め込みデータを更新する。
4. 描画を変えたいタイル種別（`type`）が増える場合は
   `src/renderer.js` の `drawTile` に case を1つ追加する。

## 新しい画風の追加方法

1. `data/styles/<id>.json` を作る。`rich.json` をコピーして `colors` を変えるだけ。
   `render.outline`（輪郭線）・`render.shadow`（影）・`render.glow`（光）で
   描き味も切り替えられる。
2. `src/config.js` の `STYLES` に1行追加する。
3. `node tools/embed-data.mjs` を実行する。

## 新しいアセット（小物）の追加方法

- 小物はタイル種別（`type`）として描かれる。`data/maps/*.json` の `legend` に
  文字と `type` を追加し、`src/renderer.js` の `drawTile` に描画を追加する。
- 色は画風JSONの `colors` に寄せること。ハードコードの色は増やさない。

## デプロイ

GitHub Pages は `.github/workflows/pages.yml`（GitHub Actions）で公開する。
`main` への push で走り、このサンドボックスは
`https://eraleltak011.github.io/playground-pixel/apps/pixel-sandbox/`
として配信される。Pages の Source は「GitHub Actions」にしておくこと。

## テスト

```sh
# apps/pixel-sandbox/ で実行
node --check src/*.js tools/*.mjs   # 構文チェック
node tools/embed-data.mjs           # 埋め込みデータ生成
node tools/validate.mjs             # マップ検証（行長・凡例・スポーン）＋ロジックの簡易テスト
```
