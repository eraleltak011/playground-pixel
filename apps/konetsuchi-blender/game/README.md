# こね土の湯

粘土風の銭湯と町を歩く、スマホ・PC向けのブラウザゲーム試作。銭湯内、県道沿い、中心地の21マップがあり、会話、人物帖、短編「青い片手袋」を遊べます。

## ブラウザで確認する

Node.js 24 を使います。

```sh
npm ci
npm test
npm run build
npm run preview
```

Vite が表示するURLを開きます。縦長のステージから始めるには `?room=outdoor&mode=phone`、大浴場なら `?room=bath&mode=phone`。パソコンは矢印キー／WASD、スマホは床タップ／十字キー。音楽はゲームの「♪ BGM」を押して再生します。

## 当たり判定を見直す

- `public/maps/*.json`：床の投影、歩けない領域、出入口や小物の位置。大浴場の通常版は `bath-walk.json`。カメラ比較用の `public/map.json` は分離しています。
- `footprints`：背景画像に対する0〜1座標の、物が**床を占める輪郭**。背景の見た目全体ではなく、実際に足が通れない輪郭を記録します。
- `src/object-footprints.js` と `src/space.js`：着地だけでなく、一歩の途中もしきい値をチェックします。
- `tests/object-footprints.test.mjs`：浴槽に入れず、縁や他の通路が使えることを確認。

修正ごとに「当たるべき場所」と「その両側の歩ける床」を両方確認し、ドアや水面の操作も再チェックします。

## GitHub

PRではテストとビルドを実行し、試遊用 `dist/` を Actions の成果物として保存します。成果物は自動公開されません。スマホでURLを開くためのプレビュー公開先は別途用意し、公開版の Pages と切り離します。

Pagesで試遊URLを作る場合は **Settings → Pages → Source → GitHub Actions** を選びます。main に変更が反映されると自動でデプロイされます。手動の場合は **Actions → Deploy game to Pages → Run workflow** で main を指定します。PRからは公開しません。

## ゲームの状態（フラグ・お金・持ち物）

フラグ・お金・持ち物は `src/engine/game-state.js` の1つの保存データ（`localStorage` の `konetsuchi.save.v1`）にまとめています。画面側から使う関数と変更通知の形は [docs/engine-contract.md](docs/engine-contract.md) にあります。URL に `debug` を付けると（例：`?debug=1`）、コンソールから `window.konetsuchi.state` を触れます。
