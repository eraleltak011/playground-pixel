# konetsuchi-blender — こね土の湯を Blender の粘土ジオラマで作る試作

生成画像の一枚絵の代わりに、Blender のスクリプトで粘土風の部屋と小物を組み、ゲーム用の画像・マップJSON・座標を同時に書き出す試作です。

```
apps/konetsuchi-blender/
  build.sh              全シーンを作り直す（./build.sh hallway で1つだけ）
  blender/clay.py       粘土マテリアル・角丸ボックス・のれん・行灯・瓦・手すり・文字・書き出しの共通部品と色見本
  blender/entry.py      玄関・番台
  blender/hallway.py    縁側廊下（中庭サッシ／男湯／女湯／休憩）。男湯・女湯の格子戸はスライドするコマも書き出す
  blender/changing.py   脱衣所（女湯）。籐かご棚・鏡台・体重計、奥のガラス戸から大浴場へ
  blender/bath.py       大浴場（主浴槽・洗い場・サウナ・水風呂・露天風呂へのガラス戸）。湯口・蛇口・灯り・当たり判定も書き出す
  blender/props.py      小物（檜の腰掛け・籐かご・鉢植え・自販機・ござ・洗い場一式）。参考シートから作成
  blender/props_sheet.py 小物を1点ずつ透過 webp に書き出す → game/public/art/props/*.webp
  blender/hero.py       主人公の試作（不採用。元の visitor.webp を使用中）
  blender/apply_meta.py ドアの判定枠・アンカー座標を game/src/blender-art.js に生成
  blender/source-maps/  元の絵のマップ（タイトル・調べる場所・カメラ合わせの基準）
  game/                 onsen_stories_demo のコピー（Blender 製の部屋だけ差し替え）
  reference/            作画資料 zip（展開先は .gitignore）
  out/                  透過レンダ、meta/*.json、hero-atlas.png（確認用）
```

## 作り直す

```sh
cd apps/konetsuchi-blender
./build.sh                       # entry, hallway をレンダ → game/ に反映（約30秒）
/Applications/Blender.app/Contents/MacOS/Blender --background --python blender/props_sheet.py   # 小物 webp
# 1シーンだけ確認用に半分の解像度で:
/Applications/Blender.app/Contents/MacOS/Blender --background --python blender/hallway.py -- --preview
```

## ゲームで見る

```sh
cd apps/konetsuchi-blender/game
npm ci
export PATH=/opt/homebrew/opt/node@24/bin:$PATH
npx vite --host 127.0.0.1 --port 5173
```

- 番台: http://127.0.0.1:5173/?room=entry
- 縁側廊下: http://127.0.0.1:5173/?room=hallway
- スマホ縦は末尾に `&mode=phone`

## 仕組み

- カメラは元の絵の `projection` に合わせて自動で解く（`clay.fit_camera`）。元の調べる位置・出入口のマスがそのまま使える。
- 光：レンダ後に `clay.light_pass` で灯りのにじみ・暖色の色調・周辺減光を足す（クレイ×光のハイブリッド）。
- 1列＝Blender の1単位。行の奥行きは部屋ごとに変えられる（縁側は1行＝1.3単位。元の絵も横長のマス）。
- `projection` は床の四隅をカメラで投影した値。ゲームの射影変換と同じ形なので手で測らない。
- `blocked` は家具の足元から。手前の低い壁は「すねまで隠れるマス」を自動で通行止め。
- のれんの判定枠（`bath-collision.js`）、タップ範囲（spot の `hit`）、絵はがき棚・呼び鈴の画面座標もシーンから出力。

## game/ で元から変えたところ

- `public/art/{entry,hallway}.webp`、`public/art/props/*.webp`、`public/maps/{entry,hallway}.json`（Blender 出力）
- `src/blender-art.js`（生成物）
- `src/bath-collision.js`：Blender の部屋は生成した判定枠を使う
- `src/furniture-scale.js`：entry・hallway の縮尺確認 overlay（元の絵の切り抜き）を外し、呼び鈴座標を生成物から読む

`npm test` は 246 件中 6 件が失敗します。どれも元の手描きの絵（entry・hallway・changing・bath）の座標や overlay を確かめるテストで、絵を差し替えたため（想定どおり）。

動線（女湯側）: 縁側 → 女湯ののれん → 脱衣所 → 大浴場 → 露天風呂／サウナ。男湯は「準備中」で入れない。
戻り先は `bath-passage.js` の `passageTo`、着地点は `facilities.js` の `arrivals`。

湯気は `src/steam.js`（Blender 製の部屋の湯船から立ちのぼる。水風呂は除く）。
湯気は湯船のほか、マップの `steam` 箱（例: サウナのストーブ上）からも出る。

サウナ（`blender/sauna.py`）と露天風呂（`blender/outdoor.py`）も Blender 製。どちらも大浴場から出入りする。
サウナのストーブの火は `embers`、露天の湯口は `flows.outdoor`、桜の花びらは `ambient.outdoor.wind` から描く。

洗い場の風呂椅子（`props.stool`）は部屋とは別のスプライト（`art/sprites/bath-seat-*.webp`）として書き出し、
`src/seats.js` で人物と前後を並べる。椅子のマスに乗ると主人公が座る。
座りは主人公パック（`art/hero/`、`src/hero-pack.js`）の sit 画像を使う。
脱衣所の籐かごの前で「タオルに着替える」と、脱衣所・大浴場・サウナ・露天風呂ではタオル姿になる（`src/wardrobe.js`）。廊下へ出ると仕事着に戻る。
主人公が奥に立つと隠れるべき小物（大浴場のタオル棚・積みおけ）は `blenderProps` のスプライトで前後を並べる。
湯気は湯船ごとのほかに部屋全体のもや（`steam.js` の `HAZE`、サウナが最も濃い）。
手前の手すりは Blender が書き出す `occluders` で主人公の手前に重ねる。

## 未対応

- 男湯・女湯ののれんの先はまだ既存の部屋のまま（男湯→脱衣所、女湯→大浴場）。男女それぞれの 脱衣所→浴場 は次の作業。
- 主人公は元の生成スプライトのまま（Blender 版は不採用）。

## このフォルダについて

- 作業の保管・ロールバック用。`app.json` は**わざと置いていません**。置くとハブと Pages のビルド対象になり、`npm test` の想定内の失敗3件でサイト全体のデプロイが止まるため。
- 公開したくなったら、失敗する3件のテストを Blender 版の絵に合わせて直してから `app.json` を追加する。
- `out/`（レンダの途中生成物）と `game/node_modules` はコミットしない。`./build.sh` でいつでも作り直せる。
