# playground-pixel

ピクセルアートのゲームやマップを試すためのハブです。

- [Pixel Sandbox](apps/pixel-sandbox/README.md): マップ・画風・時間帯を選べる2Dサンドボックス
- [常盤グランドホテル](hotel-game/README.md): Android向けホテルロビー探索MVP

## GitHub Pages

`main` への push で GitHub Actions が両アプリを検証・ビルドし、次の構成で公開します。

- `/`: アプリ選択ハブ
- `/apps/pixel-sandbox/`: Pixel Sandbox
- `/apps/tokiwa-hotel/`: 常盤グランドホテル

初回公開前に GitHub リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** に設定してください。
