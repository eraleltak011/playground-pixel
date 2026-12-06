# 商店街 — Street MVP 0.1

昭和レトロな商店街を歩く探索 MVP。常盤グランドホテルと同じ作りで、Phaser 4.2.1 + TypeScript + Vite + WebGL、スマートフォン縦画面 480×704。

## 遊び方

- 床をタップすると、その場所まで歩きます（A* + 経路スムージング）。
- 店先や自販機、立て看板をタップすると、のぞいて一言表示します。
- 昼 / 夕暮れ / 深夜の切り替えで、空・灯り・窓明かりが変わります。
- 写真ボタンで今の画面を PNG 保存、入口ボタンで入口に戻ります。
- 2人の NPC（おばあちゃんとサラリーマン）が通りをぶらぶら歩いています。

## 仕組み

- `maps/street.json`：マップ定義。歩行範囲、スポーン、足元の衝突矩形、調べるゾーン、灯りの位置。
- `src/textures.ts`：全テクスチャをコードで手続き生成（canvas 2D）。背景 3 枚（昼・夕暮れ・深夜）と店先・自販機・電柱・鳥居などのスプライト。**画像ファイルは一切コミットしません。**
- `src/navigation.ts`：A* 経路探索と移動。hotel-game と同じ設計。
- `src/scenes/StreetScene.ts`：シーン本体。タップ移動、時間帯クロスフェード、NPC の徘徊、調べる、写真撮影、デバッグ表示。

## 開発

```sh
npm ci
npm test        # 経路探索とマップのテスト
npm run typecheck
npm run build   # dist/ に静的出力を生成（dist/ はコミットしない）
npm run dev     # http://127.0.0.1:8080
```

公開はリポジトリの GitHub Actions（Deploy Pages）が行います。`apps.json` の `shopping-street` エントリにより `/apps/shopping-street/` として配信されます。
