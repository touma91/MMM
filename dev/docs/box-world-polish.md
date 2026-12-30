# Box World Engine — 箱庭の品質改善（Polish 1）

本番 `main` は変更せず、旧V10を既定表示として残す。新エンジンは `?boxworld=preview` の比較プレビューで確認できる。iPhone Safari実機による確認前には本番切替をしない。

## 今回の変更

- **地形・景観**：道と中央広場を編集できるタイル地形として新設計。滑らかな回遊路、石畳の縁と目地、拡張区画をつなぐ道、南の水辺、花壇や樹木を独立データで配置。複数の地形材質のマスクが同じタイルに共存し、保存できる。全体の一枚絵は新エンジンで使っていない。
- **描画**：全体スプライトの足元を基準に深度を決定し、ベンチは前後分割。複数の花と樹木が1つの素材にまとまっていたものは個別の素材領域として扱う。施設に重なっていた植栽を整理。地面には独立した材質、接地影、個々の区画を描画。
- **住人AI**：対向する住人を避ける再経路探索、停止時の迂回、古いセーブの障害物内座標からの復帰、施設消失時の予約解放。温泉・フードコートの入室後の行動を新エンジンの住人状態で描画。ぶっち・たけっちの特別行動では可能な場合に温泉の2枠を確保して移動。だいっち・まゆっちのつむごん解放条件を保持。
- **モバイル入力**：独立カメラで全体表示、タップ、一指パン、二指ピンチ、ズームボタンを管理。新しいカメラを使うプレビューだけ入力を捕捉し、旧カメラとの二重反応を防ぐ。施設と住人、空き地のタップに同じ座標変換を使う。
- **保存**：旧V10の育成、図鑑、住人ID、インベントリを維持。比較プレビューの専用セーブを読み込んだとき、旧レイアウトのみ一度更新し、住人・イベント・既存施設・追加オブジェクトを保持。通常表示には新形式の保存を書かない。

## 自動回帰テスト（依存パッケージ不要）

```sh
node tests/box-world-regression.cjs
```

対向歩行、障害物に重なった旧座標、室内行動、予約先削除、ペア行動、複数材質の保存、既存の15施設を複数住人が利用する6分間のシミュレーションを複数の乱数初期値で確認する。テストは独立したメモリセーブを使う。

## 手動確認

1. 開発用ページの通常表示と `?boxworld=preview` の新表示をそれぞれ確認する。テスト環境は専用の新規ブラウザプロファイル（本番のセーブを使わない）を推奨。
2. `?boxworld=preview&debug=1` で `renderer=box-world` と `BOX TEST` の全項目を確認する。
3. 全体表示、ズームボタン、ピンチ、パン、施設・住人・空き地タップ、室内の動きを確認する。
4. 2人以上の住人が長時間停止し続けず、障害物をすり抜けず、施設利用・交流を行うか確認する。
5. 再読込で住人・育成・図鑑と新形式の景観を復元できることを確認する。
6. 実機で旧V10同等以上の景観と操作性を確認後に、主系切替を決める。

## 残課題・制約

- iPhone Safari 実機でのフレームレート、タッチ、長時間稼働、セーブを確認する必要がある。
- 主系移行はまだ行わない。プレビューには旧V10互換ブリッジが残り、育成・図鑑・拡張UIは旧状態と連携する。追加施設の専用内装、個別の新キャラクター素材などは後から拡張できる。
- 旧V10の一枚絵に含まれていた細かな風景の完全再現ではなく、新しい独立した素材で華やかさを再構成した。

## 2026-12-21 開発検証結果

隔離したローカルのChromium（390×844のモバイル画面、タッチ操作を有効）で、旧プレビューのセーブを取り込んだ状態と再読み込みを確認。実セーブは使用していない。

- 19/19 セルフテスト成功、画像40/40読み込み、JavaScript例外なし。
- 旧プレビュー184エンティティから新レイアウト346エンティティへの移行成功。既存の住人ID、育成・図鑑データおよびテスト用インベントリを保持。
- 対向歩行の回帰試験、障害物内の初期位置からの復帰、6種類の乱数で各6分間・住人5人の施設訪問、定員、隠し卵、ペアが実際に温泉を利用する試験に合格。
- 拡大したフードコートのタップ、室内の住人、住人プロフィール、未開放区画のタップ、二指ズーム・一指パン、専用セーブの保存と再読み込みに合格。
- iPhone Safari 実機については未検証。これは完成判定ではなく、より高品質な比較プレビューを提供する段階。

## 追補：通路・植栽再設計（レイアウト3）

メイン通路、施設前のアプローチ、中央広場、拡張区画の歩道を、共通の図形定義から描画する。通路の幅を揃え、曲がり角を丸め、旧来の不自然な曲線と植栽による舗装の穴を解消。植栽の接地範囲は舗装・施設・区画・出入口との干渉を検査し、芝生へ再配置する。混雑や施設の出入口の余白を優先し、過密な植栽は整理した。道の上の花壇を意図的に認めない。長い歩行時にセル間の小さな障害物に引っかかる問題も、A* の各辺に連続衝突判定を加えて修正。

- レイアウト2の346要素からレイアウト3の239要素（植栽111）へ。実際の石畳マスクと植栽の接地範囲の重複は0件。
- 19/19 ブラウザ内部テスト、画像40/40、JavaScript例外なし。旧プレビューからの住人ID・図鑑・インベントリ保持、再読込・移行成功。
- 6種類×6分×5人の歩行・施設利用検証、対向ルート、温泉ペア行動、保存復元、材料マスク、道路と施設入口・拡張区画の検査に合格。
- iPhone Safariの実機確認は引き続き必要。既定の旧V10と本番ブランチは変更しない。

## 追補：道優先の住人生活（2026-12-21）

舗装の実データ（4pxサブセル）から経路コストを算出し、道を優先するが芝生や必要な迂回も選べるようにした。編集後は地形リビジョンに応じてキャッシュを更新。A* の優先キューの取り出し処理も修正し、経路の不自然なジグザグを解消。性格・既存ニーズ・食事/活動/休憩の時間帯を組み合わせ、直近の施設の繰り返しを緩やかに抑制。住人一覧とプロフィールに実際の移動先を表示。育成・キャラクター解放条件・地形およびセーブキーは変更しない。

隔離モバイルChromiumで南側入口から15施設への経路を比較：歩行距離に占める石畳が57.1%→97.2%、全経路距離は1.23倍。これは経路探索の診断値であり、どこでも97%になるという意味ではない。5人の実際の歩行、19/19セルフテスト、画像40/40、旧プレビューから住人ID・図鑑・インベントリ保持、再読込、JS例外なし。回帰試験では実マップの道データを反映した住人5人×6分×6パターン、迂回・芝生目的地・道路変更の追従、ペア行動、性格/時間帯/ニーズのテスト全合格。iPhone Safari実機は未検証。

## 追補：友達同士の待ち合わせ・同席

会話で相互の親密度が育った住人同士は、性格・ニーズ・距離・施設の空き枠を考慮して、一緒に遊びに行くことがある。2人分の経路・枠を同時に確保できた場合だけ出発し、先に着いた住人は入口で待つ。2人が揃ってから実際の施設利用を開始する。仲良し同士のフードコート利用では同じテーブルに座り、終了時刻も揃える。予定が崩れた場合は待ち続けず単独利用へ戻る。親密度は実際に合流した時だけ増える。ぶっち・たけっちの固有サウナイベントは残し、隠し卵・育成・解放条件は変更しない。

施設内は移動フェーズごとに同席位置も補間し、名前を読みやすくした。状態が変わらないフレームでは室内の情報パネルのDOMを再作成しない。隔離ブラウザ上で待ち合わせ中の再読込、同時入店、別々の予約枠、実際の画面タップと同一テーブルでの食事表示を確認する。回帰試験では待ち合わせ、同時入店、満員時の予約拒否、同行者・施設消失時の回復、親密度による自発同行、既存の固有イベントと長時間の定員を検証。

## 追補：フードコートの室内動線・奥行き（Polish 5）

比較プレビューのフードコートでは、元の960×640の描画を床・壁・カウンター等の固定背景と、8組のテーブル家具、中央の植栽、前面柵2個、入口テントに分けた。家具12要素は個別の画素領域・深度を持ち、歩行する住人と同じ順序で合成する。空室の合成結果は元画像と画素単位で一致する。完全な家具の自由配置機能ではなく、元の絵柄を保った室内エンジンへの第一段階。

各テーブルの椅子と足元障害物を設定し、入店、注文、料理の受取、椅子への移動、食事、退店の順に物理的な通路を歩く。料理受取後は小さなトレーを描画。友達同士は従来の予約を保ちながら同じテーブルの異なる椅子を使う。前面柵と入口テントの遮蔽も反映する。家具を回避する経路検証は6予約枠×6テーブル×2席×4歩行フェーズ（288件）。着席・離席の最後／最初の短い区間のみ椅子の接地範囲に入る。

温泉の新しい独立パーツ化、室内の住人同士の動的な回避、自由な家具移設、iPhone Safari実機確認は今後の課題。旧V10と本番main、育成・図鑑・セーブ形式・施設定員は変更しない。

隔離モバイルChromiumで、旧画像と新しい12要素の合成の差分が0 RGBAチャンネル、19/19セルフテスト、40/40既存素材の読込、2人の実際の入店・移動中の再読み込み・同じテーブルの別々の椅子での食事、図鑑・インベントリ保持、JS例外なしを確認した。定員と長時間シミュレーションを含む既存回帰試験も全合格。

## 追補：温泉の室内動線・水面・湯上がり（Polish 6）

温泉の既存内装を、岩・浴槽前柵・段・手すり・断面壁・ロッカー・タオル籠・牛乳売場・ベンチ2個・のれん・植栽など14個の独立した描画要素に分ける。フードコートと同じアトラス分割器を使い、空室の合成結果を元画像と一致させる。カウンター／壁／背景の全てを自由配置できる段階ではない。

入店、脱衣所での準備、浴場へ移動、入浴、休憩所への移動、着席、牛乳、退店の8フェーズ。既存の温泉画像は浴場と脱衣所の断面を並べて描いており、接続通路が見えないため、のれん側と浴場右側を目立たないフェードでつなぐ。断面壁を直線で通り抜けない。室内の移動は元絵の足元通路に沿う専用の経路。浴場の段から湯船に入り、水面では頭の上下と波紋を描く。湯上がりに実際のベンチに座り、牛乳瓶を口元に運ぶ。4人分の異なる入浴位置・着席位置を用意し、同一時刻での同行も維持する。描画順は室内家具と住人で統合。室内での住人同士の動的な回避は引き続き課題。

4人分×8フェーズ×1,001時点の座標・連続性・カットアウェイ間の見えない切替・別々の入浴/着席位置を試験。前回のフードコート288経路、既存の長時間・定員・固有ペアイベント・保存テストは引き続き実行。旧V10と本番mainは変更しない。

隔離モバイルChromiumで温泉14要素とフードコート12要素の空室合成はそれぞれ元画像との画素差分0。19/19セルフテスト・40/40素材読込、ぶっちとたけっちの実際の入店、脱衣所、移動中再読込、2人それぞれの入浴・牛乳・退店、図鑑とインベントリ保持、JS例外なし。Nodeの全回帰試験も成功。実機iPhone Safariは未検証。

## 追補：屋外施設の専用ポーズ（Polish 7）

広場の住人が施設到着後にただ立っている状態を減らした。ベンチ6か所・藤棚で実際の座面に座り、ピクニックはテーブルと椅子を元アトラスから独立した素材領域に分け、既存の食事アニメを表示する。遊具は予約済みの入口位置を起点として、はしごを登り、滑り台から滑って、入口付近に戻る一連の専用モーションを描画する。屋根を手前のパーツとして分け、住人との重なりを改善。観覧車は既存の窓に乗客の顔を表示、メリーゴーラウンドでは馬の座席に乗って小さく上下する。現時点では乗り物本体の回転はまだ実装していない。噴水・滝には水面の小さな動きを追加し、隣の素材が混じっていたメリーゴーラウンドや噴水の一部の描画範囲を整理した。

屋外の行動は予約・到着・滞在時間を基にした表示座標で、シミュレーションの歩行座標と予約枠は引き続き既存の合法な乗降位置を使う。実セーブを書き換えず、再読み込み後も滞在経過に応じたポーズを復元する。画面上の住人タップは表示位置と照合する。34予約枠×1,001時点の投影座標、見える状態での不連続な飛び移りの有無、元座標を変えないこと、家具の独立描画パーツを検証した。動的な混雑や施設本体の可動パーツの改善は次段階。旧V10・育成条件・本番mainは変更しない。

隔離モバイルChromium（390×844）で、19/19セルフテスト、40/40素材、ぶっちの実際のベンチ着席・ピクニック、たけっちの実際のはしご登り・滑り台、再読み込みと図鑑・インベントリ保持、JS例外なしを確認。乗り物の乗客表示は隔離フィクスチャでも確認した。タッチで住人詳細が開いた直後に互換クリックで閉じてしまう問題を再現し、直後の同位置のクリックだけ抑制する修正を加え、表示位置へのモバイルタッチでぶっちの詳細が開いたままになることを確認。iPhone Safari実機は未検証。

## 追補：広場拡張と混雑への対応（Polish 8）

屋外の歩行回避では、着席・乗車中の住人を見えない乗降地点の障害物として扱わない。実際の表示位置のうち歩ける地面に接しているものを使い、乗車・登攀中や設備の内側にいるものは歩行障害から除く。近接した住人は互いに離れる方向へ移動できる。経路の終点が予約位置ではなく近傍の別地点になった場合は訪問成立にせず、空いている他の枠や再経路探索を試す。名前と行動の吹き出しは住人本体と独立に配置し、混雑時の重なりを抑える。

拡張区画の施設は歩道上に4人分の利用枠を置いていたため、建物前の敷地内に3〜4人分の専用スペースを設け、前庭の舗装を南側の主通路に接続した。古いプレビューの建物データからも入口・予約位置を更新する。既存の建物画像2種は透過部分・横方向の破損で浮いて見えていたため、プレビューでは5種の施設それぞれに異なる屋根、窓、看板、入口を持つ独立した描画を追加（元素材と旧V10は保持）。新建物の専用室内はまだ未実装。3人でエリア開放、個々の建物の解放条件・定員は変更しない。

Node全回帰試験に加え、3区画・全11予約枠への実経路、4人の同時到着、設置時に住人が建物内にいた場合の復帰、保存復元を検証。隔離モバイルChromium（390×844）で2人の開放ボタン無効、3人で開放、設計事務所・スポーツクラブ・4人で図書館の実UIからの建設、スポーツクラブ4人の同時到着、再読み込み後の3施設・4住人・図鑑・インベントリ保持、19/19セルフテスト、40/40素材、JavaScript例外なし。室内の住人同士の動的な回避と専用内装、育成から広場までの実機検証は引き続き課題。本番mainと既定レンダラーは未変更。

## 追補：室内の混雑・譲り合い（Polish 9）

フードコートと温泉の既存室内経路に、時間方向の通行予約を追加した。入室時に他の住人の予定経路と照合し、80msごとの候補から、入口で待つ／通路上で譲る／進むを選ぶ。経路の始点と終点だけでなく移動中の最接近も確認する。住人ごとの移動・待機予定はシミュレーション側で保存し、描画はその進行状況を参照する。既存の室内図・家具・当たり判定・定員は維持。入口待ちの住人は外に残り、通路待ちでは足踏みせず、状態も表示する。旧プレビューで進行中の従来の行動はそのまま継続する。旧V10、本番main、育成条件は変更しない。

友達同士は双方の予約枠を保ち、フードコートでは上側の予約番号のテーブルを共有して、別々の椅子に座る。先に着席・入浴した住人が一緒に楽しめるよう、食事・入浴フェーズの滞在を長めに取る。混雑時は実際の同席や安全な移動を優先するため、各人の訪問終了が数秒〜十数秒延びることがある。実行中の他の訪問をキャンセルして経路を作り直さない。室内の自由配置・汎用動的経路探索ではなく、既存の独立した家具と専用ルートに対する時空間予約である。

Node検証：定員6人のフードコート、4人の温泉、全21組の予約枠ペア（カフェ15、温泉6）の経路を20msごとに検査。満員同時来訪の従来方式では足元距離18px未満がそれぞれ709サンプルだったが、新方式は双方0。最小距離はそれぞれ24.5px・24.4px。全ペアで同席食事／入浴の重なりを確認（固定した標準滞在時間の試験）。計画中の待機が保存と再読込で一致。過去の歩行、定員、隠し卵、拡張を含む全回帰試験に合格。

隔離モバイルChromium（390×844）で6人／4人が実際に同じ施設を利用し、エンジンの時間を進めて定員・足元距離・譲り合いを確認。保存と再読み込み後の室内経路計画・図鑑・インベントリを保持、40/40素材、19/19セルフテスト、JS例外なし。別試験でぶっち・たけっちの実際の待ち合わせから同席食事、同時入浴、画面描画を確認。iPhone Safari実機の処理負荷は未検証。次段階は育成から広場の連続性・長時間安定性と実機向け操作確認。

## 追補：育成連携・長時間検証（Polish 10 / プレビュー候補）

実際の育成ボタンで2・7・13回の成長、ぶっち・たけっちの最終進化、送り出し、次の卵、同名の重複防止、図鑑、既存の隠し卵と拡張を確認した。不具合3点を修正：送り出した直後に住人数が古い表示のままになる、全キャラクターにぶっちの最終画像が表示される、確認付きの全リセット後に旧世界が保存し直される。ぶっちとたけっちはそれぞれ既存の本人用素材、未制作の最終キャラクターは既存アイコンの仮表示とし、実在人物の姿を推測して追加しない。幼少期は名前や個性のない共通の小さなドット絵。卵の途中切替を防止し、選んだ隠し卵は再読込でも保持する。全リセットは確認を受けた操作に限り、旧データと比較プレビューのデータを初期化して再起動。

プレビューで育成・図鑑を開いている間は見えていない広場キャンバスを毎フレーム描画しない。住人の生活シミュレーションとセーブは維持。共有データの照合は500msごと、送り出し・建設・明示的セーブでは即時実行。育成画像は段階・キャラクターが変わる場合だけ再生成。変更した legacy-sync 等の読込キャッシュバージョンも揃えた。素材数、表示解像度、屋内・屋外の画質を落としていない。

隔離モバイルChromium（390×844）：ぶっち・たけっちの通常育成、ぶっちの重複登録防止、だいっち・まゆっちの既存住人フィクスチャからつむごんの卵解放、途中育成から再読込、つむごんの育成と送り出し、住人5人・図鑑3件・建設1件・インベントリの保存復元、実タッチで住人詳細、リセット取消・実行・再読み込みを確認。旧既定表示も育成・送り出し・再読込・リセット成功。40/40素材・19/19セルフテスト・JS例外なし。育成画面3秒間の非表示広場描画0回、共有同期6回（通常の広場表示では描画再開）。

Node：従来の全回帰試験に加え、8住人・3建物を配置した20分間の加速シミュレーションを乱数2種で実施。全員31〜37回訪問、定員・予約枠の重複、歩行停止、障害物、全12回の保存復元を検証。保存は約363KB、クラウドNode上の1更新の95パーセンタイルは約0.8ms、室内経路生成等の瞬間処理は最大約188ms。iPhone実機の性能値ではない。

追加検証コマンド（すべて隔離環境）:
```sh
node tests/box-world-regression.cjs
node tests/box-world-soak.cjs
# 任意: Python Playwright + Chromiumを用意し、ローカルでHTTPサーバー起動
python -m http.server 8767
# 別端末/ターミナルから（テスト専用の新規ブラウザプロファイル）
python tests/lifecycle-smoke.py
```

**今後の重要な決定と残課題:** 旧プロトタイプの進化候補には説明用の仮キャラクターが残り、だいっち・まゆっちの正式な育成ルート／本人用素材は未制作。正式な身内限定の進化候補を確定してから置き換える（既存セーブの住人は削除しない）。追加建物の専用内装、乗り物本体の可動パーツも未完成。プレビューは育成・広場連携を通した比較候補であり、本番main／既定レンダラーの切替は本人の実機確認と判断を待つ。

### Plaza clarity 11 — roads, seating and terrace polish
- Based on the 12/21 feedback: the old non-preview V10 ground includes blurred illustration edits; the new preview uses independent scenery and materials. This iteration is scoped to that preview, not a production renderer switch.
- Removed the two dead-end paving nubs beneath the west/east benches. The benches now sit on a shared south fountain terrace with valid paved boarding slots. Wisteria and pond have coherent viewing terraces; picnic sets use their own connected patios.
- Plant silhouettes are kept clear of benches, chairs, lamps and signs; seats no longer sit under planters. Removed redundant fixtures and adjusted placements. Pixel-scale grass detail replaces large smooth turf gradients. Pond sprite masks crop stray atlas debris.
- Each picnic set now has a complete independently masked table, two mirrored complete chairs, a parasol pole and canopy from the original artwork; seat anchors and depth sorting match the furnishings. Outdoor capacity badges no longer cover the seated residents.
- Version 3 preview migration updates only authored roads that still match their original material, preserves edited tiles, existing residents, built facilities and additional player objects; moved bench reservations safely replan.

### Ride and garden life 12
- Ferris wheel: real rotating rim and spokes, 10 independently masked upright gondolas using the authored art, original stationary support/ground/front-rail layers. Residents are assigned to disjoint cabin groups by reservation slot and the cabin nearest the boarding position. Passenger windows and the projection share the same timestamp and vehicle identity; 15-second revolution with boarding/exit fade, no physical path or slot mutation.
- Carousel: moving floor spokes and six independently masked horses, bob, mirrored travel direction, per-horse poles and back/front depth, stationary original roof/rail/flower layers. Riders share the saddle's projected position, with saved start time deterministically selecting a mount. Cached native sprite masks reduce per-frame drawing work.
- Locked plots: three distinct managed flower gardens using native pixel artwork and readable wood lock signs. No unlock-rule, terrain, tap, collider or save changes; unlocked and occupied drawing remains unchanged.
- The game clock now interpolates daylight, warm dawn/evening and nighttime tint. Actual standalone streetlight bulbs light up with anchored pixel light pools; fountain and pond water flow and trees sway subtly around their stationary ground anchors. Applied before nameplates, no world-state changes, legacy default unaffected.
- Node ride projection sample test (120 boarding phases per ride; 2/3 slots) and full engine regression passed; real 390×844 Chromium verifies all 19 self-tests, four genuinely changed rendered frames, attached passenger IDs preserved after reload, 41 moving ride parts, three garden plots, and day/dusk/night scene with eight lanterns, water motion, anchored tree sways. 1200×2100 render averages measured in cloud Chromium only (not iPhone).
- Integrated render average 5.53 ms on cloud Chromium, 8-resident 20-minute soak twice (31–36 visits/character, 12 save restores), and real育成・sending・expansion・reset lifecycle also passed. Legacy normal mode still passes. Actual iPhone performance remains for device review.

### Dialogue 13 — conversational framework and actual named invitation
- `js/engine/dialogue-catalog.js` separates common (10), situational (22), character (4), and named-pair (1) templates. Context tags: game-clock period, meal/bath/rest/look locations, needs and most recent facility; no new resident identities. Greetings naturally occur on the first encounter in each game day/period and recent topics are deweighted. Each template specifies a stable ID, topic, role-indexed turns and conditions. Add owner-supplied phrases to the corresponding bank; no character-specific sayings are inferred.
- Owner supplied 12/21: ぶっち「ありがとーま」「おしごとおわったぞーい」; たけっち「気づいたんや(笑)」「そんまほれな」. Pair: たけっち「どうせ暇でしょ？」→ぶっち「風呂行こかー」. The exact strings are kept. The paired invitation uses the existing named action and reserves two onsen spots only when both conversation turns have finished; if a route/capacity is unavailable, no fake visit is logged.
- Interactions originate at real nearby encounters with clear line of sight; a brief chat can pause an independent walking route, easily resume it, or happen while both guests are actually at a seat/shared meal/bath. New social destination choice helps residents meet even with only two in town. Individual/coupled facility reservations and interior room traffic are preserved.
- Alternate speech bubbles are laid out separately from stable nameplates, including inside shared-room activities; last three conversations are shown in the plaza status panel and persisted. Cancel on disappearing companions, invalid location or expired activity. Avoid displaying unsaid future turns in the transcript. Legacy default and the育成/cast system unchanged.
- Unit tests: both turns in rightful order, saved dialogue, first greeting, context, owner banks, safe passing, no speech through walls, actual paired meal reservations and single deferred trip. Browser: real rendered alternating greeting and supplied invitation, stable labels, reloaded transcript, actual pair routes and entry into onsen. Two-resident 20-minute tests with three seeds: 5/10/12 organic conversations and 34–37 facility visits per resident; variant named sauna invitation also occurred organically.
- Final full regression + 8-resident/20-minute expanded soak for two seeds passed (29–35 visits each, six restores per run), no overbooking/deadlocks. Browser rechecked after organic encounter tuning.

### Promenade 14 — single avenue at the expansion gardens
- 12/21 user marked the redundant parallel road in front of the three expansion gardens. Removed the upper east–west routes at y=1000 and their small seat branches; the continuous cross-park avenue at y=1042 remains. Direct north–south links connect the picnic patio and playground. The two south benches sit directly along the avenue and their actual paved approach/seat hit targets move together.
- Preview layout version 5 migrates both v3 and v4 authored road masks; only cells still matching their old authored material are changed, preserving user-edited materials, custom objects, existing residents, event records and buildings. Active reservations at relocated seats replan safely. No character, conversation, or expansion rules changed.
- Regression verified the old road is absent at six sample points, the remaining avenue is continuous, bench slots stay on paved routes, no planting overlaps furniture/paving, and routing/capacity/room traffic work. Actual mobile Chromium v3→v5 and v4→v5 migration + seated rendering passed.

### Character poses 15 — authentic portrait and furniture alignment
- The preview character rig uses the existing final-evolution portrait heads of ぶっち and たけっち, with independently drawn limbs and consistent outfits. Authored walking frames, bending knees, lowering into the seat, utensil movement and a straddled riding pose share a stable hip/foot coordinate system. Other historical characters retain their existing fallback until official art is provided; the 育成 portrait, roster, personality, unlocking and saves are unchanged.
- Bench, wisteria and picnic hip coordinates reference the actual pixel seat surfaces. All 12 food-court chair anchors have separate plate locations, facing, and selective chair-back occlusion. The plate belongs to the real tabletop, not the character sprite. Carousel saddle anchors and horse direction use the same clock as the rotating mounts; the roof valance has additional headroom for riders.
- Added 27 seat anchor checks, 480 carousel motion samples and isolated 390×844 browser test (portrait identity present, distinct walking/sitting/eating/riding frames, actual shared meal and no page exceptions). Full engine, room-traffic, ride and dialogue regressions passed. No changes to legacy default or production save.

### Town sprites 16 — cohesive full-body pixel art
- Owner feedback 12/21 23:38: prioritise coherent whole-body pixel artwork over copying the original face. Removed the portrait-head/flat-limb composite from preview rendering. The new illustrated atlas uses a consistent low-resolution pixel grid, original outfits and recognisable silhouettes for ぶっち/たけっち, with six separate whole-body frames each (idle, two walking, seated, side-reaching meal, mounted). No known character identities, care artwork, growth or save changes.
- All frames maintain native proportions; actual seating coordinates and deterministic rotating saddle locations still control sprite placement. The miniature characters are scaled to the outdoor architecture and fit the larger food-court chairs at the room's own art scale. The original legacy mode is unchanged; bath/cabin use the cohesive sprite head only when the body is physically hidden.
- The new sprite atlas is embedded as a small transparent PNG in a separate JS asset, loaded only for the preview renderer. The existing 27 seat anchors, 480 saddle samples, distinct full-body poses, and isolated browser checks remain.

### Town scale 17 — furniture-relative scale
- Owner approved the cohesive character design, but noted scale looked wrong. Increased the shared sprite unit by 20%, then adjusted bench/picnic/wisteria scales relative to their furniture. Keep exact hip anchors and match the new foot projection with the seated sprites. Food-court size matches its larger artwork; the outdoor picnic tabletop is lowered while the bottom, chairs and path footprint stay fixed. Plate depth is now between tabletop and front residents, avoiding painting a plate over a face.
- Isolated mobile screenshots verify both characters at real benches, picnic seats, the food court and carousel. 19 engine self-tests, 27 seat anchors, 480 saddle positions, ride and dialogue tests passed.

### Town contact 18 — characters belong inside the scene
- Owner felt cohesive sprites still looked pasted on. Kept the approved artwork, but added clipped seat contact shadows, small ground shadows under shoes, true foreground bench arms, picnic chair edges, wisteria columns and individual hanging flowers. The seat slat and seat-facing depth are now distinct from the original full sprite. Wisteria and bench seating anchors are calibrated to the actual wood, not a generic bounding box.
- Carousel saddle projection uses the authored red/blue saddle tops and a stable saddle-centred pivot through mirror changes. Pole offset follows travel direction smoothly and the horse's neck passes in front of the rider where it physically overlaps. The source artwork and reservations are unchanged.
- Cohesive sprite tone is gently warmed in the food court and carousel, shaded under parasols and wisteria, and cached without blurring pixels. Native contact shadows bind feet/hips to the actual furniture. 27 seat anchors, 480 motion samples, 720 saddle/pole checks, 19 mobile browser self-tests and actual seated scenes pass; no gameplay/save changes.

### Town meals 19 — visible food on real tables
- Owner's iPhone screenshot showed a lone diner at the northwest food-court table with the plate hidden by their face. Each of the six actual table surfaces now has hand-checked serving candidates, with a larger central meal for a single guest and separate staggered dishes for pairs. Slight seat-centre refinement remains within the real chair art; physical routes, reservations, traffic and saves are unchanged.
- The renderer measures opaque silhouette coverage from both authored meal frames, selects stable positions away from the face/plant/lamp, and caches the allocation. Plates are at tabletop depth, not stamped in front of a person's face. The outdoor picnic tables use the same rule, with independently visible dishes and small actual seat-centre adjustment.
- A real 390×844 isolated Chromium fixture tests both residents alone at each of six tables, both pair seat permutations, and both outdoor tables solo/shared (42 plates). All 12 solitary indoor plates had 100% sampled visibility across both eating frames; every plate passed the ≥85% threshold (lowest indoor 94.7%, exterior 100%). Captured actual rendered images; 19 engine self-tests, full regression, seating/saddle tests passed.

### Takecchi 22 — approved character appearance
- Owner chose the existing narrow eyes and restrained grin, provided four reference photographs for natural black hair, and approved a slightly more oblong lower face with reduced cheek blush on 12/22. A single cohesive new final-evolution portrait and six matching full-body town frames (idle, alternating walking, bench, eating, ride) use the approved side-fringe, lean cheeks and navy/charcoal outfit. The entire Butchi atlas row remains pixel-for-pixel identical; the old portrait and default rendering remain intact.
- A small preview-only care portrait adapter supplies the final-evolution art and uses it in the discovered entry of the collection book, preserving the existing progression, names, trait scores, save key, historical rewards and default legacy mode. Raw reference photos are not included in repository assets.
- Verified the actual 390×844育成 screen, discovery book, save/reload, sending both residents to the park, hidden egg, expansion, resetting, and default legacy mode. Native 19 self-tests, 27 seat anchors, 480- and 720-sample ride checks, all 42 meals, and dialogue tests passed with no JS exceptions. Tested the original Butchi atlas bytes unchanged.

### Walk direction 23 — real front/back poses and distance-driven steps
- Overnight QA found both residents displayed a right-facing walk even while travelling north or south, and walking used the same global time-based two-frame alternation. Added twelve matching whole-body sprites for both approved characters: front and back idle plus two alternate footfalls for each. The existing approved 12 pose atlas and Takecchi care portrait remain unchanged. East/west retain their authored side sprites and mirror only as appropriate.
- Orientation is derived from actual movement (including collision sidesteps), with diagonal-turn hysteresis. The actual travelled distance drives a four-phase step/pass-through cycle with stable resident-specific offsets. Stopping to greet or waiting no longer advances the walking pose; vertical conversation partners turn towards each other while keeping the original route and reservation. Indoor routes and outdoor seat approaches derive their visual heading and foot phase from the same authored path; seated, climbing, riding and eating poses remain unchanged.
- Isolated 390×844 browser confirms actual north/south travel visibly showing the back/front of the two residents, four distinct views, two alternate strides, four actual distance phases and real indoor route projection. 19 self-tests, 27 seat/720 support and saddle checks, all 42 meal checks, vertical passing dialogue, full engine regression and two 8-resident 20-minute soaks (28–34 facility visits per resident, 12 save restores) passed. No path, timing, behaviour, roster or production save changes.
