# playground-pixel

ピクセルアートのゲームやマップを試すためのハブです。

## 遊ぶ

- ハブ: https://eraleltak011.github.io/playground-pixel/
- Pixel Sandbox: https://eraleltak011.github.io/playground-pixel/apps/pixel-sandbox/ — マップ・画風・時間帯を選べる2Dサンドボックス
- 常盤グランドホテル: https://eraleltak011.github.io/playground-pixel/apps/tokiwa-hotel/ — Android向けホテルロビー探索MVP
- 商店街: https://eraleltak011.github.io/playground-pixel/apps/shopping-street/ — 昭和レトロな商店街を歩く探索MVP

## デプロイの仕組み

`main` への push で GitHub Actions（Deploy Pages）が走ります。

1. `apps.json` に書かれたアプリを全部拾う
2. `type: static` はそのままコピー、`type: vite` は `npm ci` → `npm test` → `npm run build` して dist を使う
3. `tools/generate-hub.mjs` でハブ（ルートの index.html）を作る
4. `_site` に組み立てて Pages にデプロイする
5. デプロイ後に `tools/verify-pages.sh` が全 URL を 200 確認する（失敗したら Actions が赤くなる）

Pages の Source は GitHub Actions に設定済みです。

> ※ 2026-12-07 時点：`apps.json` と `tools/` のスクリプトは追加済みで、ワークフローへの組み込みは対応中です。組み込みが終わるまでは、従来どおりワークフロー内にアプリが直接書かれています。

## アプリの追加方法

1. アプリを `apps/<id>/` に置く（ビルドが必要なものはソースをルート直下に置いて `apps.json` の `source` に書く）
2. `apps.json` に1件追加する（`id`・`source`・`type`・`name`・`description`）

これだけで、ハブのリンク・ビルド・デプロイ・確認まで全部自動で付いてきます。ワークフローとハブの手直しは不要です。

## ローカル確認

```sh
node tools/generate-hub.mjs
BASE_URL=https://eraleltak011.github.io/playground-pixel bash tools/verify-pages.sh
```
