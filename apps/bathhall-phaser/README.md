# 白波の大浴場：Phaser版

Canvas版と同じ38×29タイル（608×464 px）、浴槽、配置、キャラクターを、常盤グランドホテルと同じ Phaser 4.2.1 / TypeScript / Vite に移植した試作です。WebGLを使える端末ではWebGLで描画します。WebGLを取得できないブラウザでは、同じPhaserシーンをCanvas互換描画で開きます。画面下に実際に使った描画方式を表示します。

- タップ・十字キー・WASD。浴槽内をタップすると、通れる最寄りの縁へ移動。
- 4つの見どころ、全体図、入口、深夜と夕暮れ、経路・当たり判定の表示、PNG保存。
- `public/map.json` はCanvas版と同じ原本です。 `src/map.ts` がタイル座標からホテルと同じピクセル座標の衝突データに変換します。
- `src/navigation.ts` と `src/types.ts` は常盤ホテル版を流用。描画・水面・四方向のキャラ・照明はPhaserシーンで処理します。
- 夕暮れと深夜の背景は `tools/build-art.mjs` で書き出して同梱。背景や配置を修正した場合は `npm run build:art` を先に実行してください。動作中に従来のCanvasビューアを埋め込んではいません。

## ローカルで試す（Node.js 24）

```sh
npm ci
npm test
npm run build
npm run preview
```

GitHub Pagesでは、 `dist/` の**中身**を `_site/apps/bathhall-phaser/` にコピーします。Viteのbaseは相対です。 `dist/` と `node_modules/` はGitに入れません。
