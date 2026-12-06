# playground-pixel

マップと画風と触り心地を試すためのサンドボックス集。ジャンルに限らず、
いろいろなマップ・画風・アセットを切り替えて遊べる基盤。
ルートはハブ（ランチャー）で、遊びたい単位を選ぶ。

## 構成

```
index.html                  ハブ／ランチャー（このリポジトリの入口）
README.md                   このファイル
apps/
  pixel-sandbox/            2D ピクセルサンドボックス（バニラ JS + Canvas 2D）
    index.html              エントリ（設定パネル + キャンバス + 十字キー）
    src/                    設定・読み込み・描画・ゲーム本体・入力
    data/                   マップ定義JSON・画風定義JSON
    tools/                  埋め込みデータ生成・マップ検証
    README.md               サンドボックスの詳しい説明
  tokiwa-hotel/
    README.md               常盤ホテルへの案内（ソースは hotel-game/）
hotel-game/                 常盤グランドホテル MVP のソース
                            （Phaser 4.2.1 + TypeScript + Vite + WebGL）
                            バイナリの PNG アセットを含むため、現状は
                            ルート直下に置いている。Pages 公開時に
                            apps/tokiwa-hotel/ としてビルドされる。
.github/workflows/pages.yml
                            GitHub Pages 公開用ワークフロー。
                            hotel-game をビルドしてサイトを組み立てる。
```

## 遊び方（公開サイト）

- ハブ：https://eraleltak011.github.io/playground-pixel/
- ピクセルサンドボックス：https://eraleltak011.github.io/playground-pixel/apps/pixel-sandbox/
- 常盤グランドホテル：https://eraleltak011.github.io/playground-pixel/apps/tokiwa-hotel/

## 遊び方（ローカル）

```sh
# リポジトリ直下で静的サーバーを立てる
python3 -m http.server 8000
# ブラウザで http://localhost:8000/ を開く（ハブ）
```

- **ピクセルサンドボックス**：マップ／画風／時間帯／賑わいを選ぶと即反映される。
  WASD／矢印キーで移動（スマホは十字キー）。フロントや屏風、鯉の池の前で
  Eキーまたは「調べる」ボタンで調べられる。NPC が歩き回る。
- **常盤グランドホテル**：ローカルで動かすにはビルドが必要。
  `cd hotel-game && npm ci && npm run build` で `hotel-game/dist/` ができ、
  `npx vite preview`（http://127.0.0.1:8080/）で開ける。詳しくは
  `hotel-game/README.md` を見ること。

## デプロイ（GitHub Pages）

Pages の **Build and deployment → Source を「GitHub Actions」** にする。
`main` への push で `.github/workflows/pages.yml` が走り、次を組み立てて公開する。

1. ハブ（`index.html`）とピクセルサンドボックス（`apps/pixel-sandbox/`）をそのまま配置
2. `hotel-game/` で `npm ci` → `npm run build` を実行し、できた `dist/` を
   `apps/tokiwa-hotel/` として配置
3. `actions/upload-pages-artifact` + `actions/deploy-pages` で公開

`dist/` は生成物なのでコミットしない（`hotel-game/.gitignore` で除外済み）。
`node_modules/` もコミットしない。ビルドは公開時にワークフローが行う。

> なぜ `dist/` をコミットしないのか：`dist/` には生成 PNG が含まれ、バイナリを
> Muse の GitHub 連携から push できないため。ワークフローでのビルドが確実で、
> リポジトリも膨らまない。手元で `dist/` を置きたい場合は
> `hotel-game/` で `npm run build` を実行すること。

## 常盤ホテルの配置について

`hotel-game/` には生成 PNG（`public/assets/`、`assets/source/`、`screenshots/`）
が約 9 MB あり、Muse の GitHub 連携は UTF-8 テキストしか push できないため、
現状は `apps/tokiwa-hotel/` へ物理移動できない。そこでソースは `hotel-game/` に
残し、公開時だけ `apps/tokiwa-hotel/` として配信する構成にしている。
git が使える環境（Codex / Claude など）では次の手順で物理移動できる。その際は
ワークフロー内の `hotel-game` という参照を `apps/tokiwa-hotel` に直すこと。

```sh
git mv hotel-game apps/tokiwa-hotel
# .github/workflows/pages.yml の hotel-game 参照を apps/tokiwa-hotel に変更
```

## テスト

```sh
# ピクセルサンドボックス（apps/pixel-sandbox/ で実行）
node --check src/*.js tools/*.mjs
node tools/embed-data.mjs
node tools/validate.mjs

# 常盤ホテル（hotel-game/ で実行）
npm run typecheck
npm test
npm run build
```
