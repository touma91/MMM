# 9人の正式キャラクター / Ver.41
- 承認済みの正面原画 v7 を全9人に使用。育成・図鑑・住人詳細に同じ正面デザインを表示する。
- 各キャラ18フレーム（東側6、前後6、食事3、遊具3）。左右は鏡映、歩行は既存の距離駆動、既存の屋内外の座面・サドル・前後レイヤー・食器判定をそのまま使用する。温泉・観覧車は正面の頭部を使用。アトラスは旧32×48相当の世界サイズを維持し、素材は2倍の画素密度で保存。
- 正面原画とモーションを元に `python tools/pack-roster-art.py FRONT_DIR MOTION_DIR` で4アトラスと高さ420pxの正面PNGを再生成できる。原画は作業環境に別保存する。人物の元写真はリポジトリに含めない。
- `js/engine/roster-catalog.js` が正式名、表示素材と育成条件の単一管理点。ぶっち・たけっちの既存育成条件・セリフ、だいっち＋まゆっちのひみつの卵解放を維持。残り7人の `condition:null` は未設定のまま。新しい専用セリフとペアイベントも本人確認まで追加しない。
- 通常プレビュー: `?boxworld=preview&v=roster-41`。未発見キャラは正体を隠し、条件未設定のカードに準備中を表示。
- 9人確認モード: `?boxworld=preview&v=roster-41&roster=showcase`。ページ内メモリ専用のテストワールドで、全員が広場に居て、育成画面で任意の最終進化を確認できる。通常の育成条件を変更・解放せず、端末の既存セーブとセッション所有者には一切アクセスしない。再読込するとおためしワールドのみ初期化。

検証:
- `node tests/care-growth.cjs`, `node tests/roster-growth.cjs`, `node tests/roster-demo-storage.cjs`
- Node canvas が利用可能な環境で `QA_DIR=../qa node tests/roster-motion-canvas.cjs`（全9人・162フレーム、実際の画像デコードと座面/食器アルファ検証）
- `QA_DIR=../qa node tests/roster-world-canvas.cjs`（実際の広場素材とレイヤー描画、9人・会話36組合せ・移動・保存復元）
- `QA_DIR=../qa node tests/roster-onsen-canvas.cjs`（9人の入退場・水面・入浴・休憩・牛乳の99状態、個別の顔、定員4人）
- ブラウザー検証: `ROSTER_MOTION_READY=1 python tests/roster-showcase-smoke.py`、ローカルHTTPサーバー port 8789 / 任意の TEST_URL。WebKit/Chromiumの実行バイナリが必要。
