# playground-pixel

ピクセルアートのゲームやマップを試すためのハブです。

## 遊ぶ

- ハブ: https://eraleltak011.github.io/playground-pixel/
- Pixel Sandbox: https://eraleltak011.github.io/playground-pixel/apps/pixel-sandbox/ — マップ・画風・時間帯を選べる2Dサンドボックス
- 常盤グランドホテル: https://eraleltak011.github.io/playground-pixel/apps/tokiwa-hotel/ — Android向けホテルロビー探索MVP
- 商店街: https://eraleltak011.github.io/playground-pixel/apps/shopping-street/ — 昭和レトロな商店街を歩く探索MVP

## アプリの追加方法

1. 新しいマップを `apps/<id>/` に置く。IDは英小文字・数字・ハイフン。
2. そのフォルダの直下に `app.json` を置く。

```json
{
  "name": "白波の大浴場",
  "description": "浴場の見た目と動線を確認",
  "type": "vite"
}
```

Vite版は同じフォルダに `package.json` と `package-lock.json` を置き、ビルドの出力を `dist/`、Viteの `base` を `./` にします。静的HTMLなら `"type": "static"` にし、公開するファイルは `public/index.html` 以下へ。 `app.json` がない試作はハブにもPagesにも載りません。

従来のPixel Sandbox・常盤ホテルは既存の `apps.json` をそのまま読みます。同じIDを2か所に登録する必要はありません。

## デプロイの仕組み

PRではビルドだけを確認し、mainへのマージで `Deploy Pages` が公開します。1つのカタログから、ハブのリンク、ビルド対象、公開後に確認するURLを決めます。Viteアプリは `npm ci`、テストスクリプトがあれば `npm test`、`npm run build` の順。ビルドに失敗したアプリがあれば、新しいサイトは公開されません。既存のPages設定はGitHub Actionsのままで変更不要です。

## ローカル確認（Node.js 24、既存ホテルのテストにはPython）

```sh
node --test tools/pages.test.mjs
node tools/build-pages.mjs
python3 -m http.server 8000 --directory _site
```

別のターミナルで `BASE_URL=http://127.0.0.1:8000 bash tools/verify-pages.sh` を実行できます。`_site/` と各アプリの `dist/` は生成物です。
