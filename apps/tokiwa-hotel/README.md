# 常盤グランドホテル（アプリ）

Phaser 4.2.1 + TypeScript + Vite + WebGL のホテルロビー MVP。
床をタップして歩く、A* の経路探索、夕暮れ／深夜の照明切り替え。スマホ縦画面向け。

## ソースの場所

ソースはリポジトリ直下の `hotel-game/` にある。このディレクトリは案内だけで、
ゲーム本体はここには置いていない。理由はルートの README に書いてある
（生成 PNG がバイナリのため、Muse の GitHub 連携では `apps/` 下へ移動できない）。

## 公開時の配置

GitHub Pages への公開時、`.github/workflows/pages.yml` が `hotel-game/` で
`npm ci` → `npm run build` を実行し、できた `dist/` をこの場所
（`apps/tokiwa-hotel/`）として配信する。公開サイトではここがゲームの入口になる。

- 公開 URL：https://eraleltak011.github.io/playground-pixel/apps/tokiwa-hotel/

## ローカルで動かす

```sh
cd ../../hotel-game
npm ci
npm run build
npx vite preview   # http://127.0.0.1:8080/ で開く
```

詳しい仕様・操作・素材パイプラインは `hotel-game/README.md` を見ること。
`dist/` と `node_modules/` はコミットしない（生成物・依存関係のため）。
