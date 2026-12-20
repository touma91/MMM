# Box World Engine プレビュー確認手順

## 公開先の切り替え
GitHub Pages の公開ブランチを、リポジトリ設定から一時的に `feature/box-world-engine` に変更する。

1. GitHub リポジトリ `touma91/MMM` を開く。
2. Settings → Pages に進む。
3. Build and deployment の Branch を `feature/box-world-engine`、フォルダを `/(root)` にして Save。
4. `https://touma91.github.io/MMM/?debug=1&boxworld=preview` を開く。

この設定は Pages のプレビュー先だけを切り替える。 `main` や既存の保存データは変更しない。

## 表示モード
- `?debug=1&boxworld=preview`: 新しい箱庭エンジンで地形・オブジェクト・住人を描画し、診断パネルを表示する。
- `?debug=1`: 旧V10の通常表示で診断する。
- クエリを外す: 旧V10の通常表示に戻る（Pages の公開ブランチがこの開発ブランチのままの場合）。

## 診断パネル
- RAF ticks: 描画・更新ループが継続しているか。
- BOX WORLD: 新エンジンのワールドサイズ、オブジェクト数、住人数、地形セル数、衝突グリッド数。
- BOX TEST: 地形・水面マスク・特殊ペアイベント・保存復元・衝突・入口・経路探索・動的コライダー・エディタ操作・深度順・カメラのセルフテスト結果。
- BOX SAVE: 新形式セーブの読込・自動保存状態。
- TERRAIN IMPORT: 石畳/水面のインポート結果。

## 保存データの安全性
- 旧V10: `uchino_minna_tchi_v01`
- Box World Engine: `ganisasu_box_world_v1`

新しいエンジンは独立キーに保存する。旧V10のデータを上書きしない。

## 元の開発表示へ戻す
GitHub Settings → Pages で、公開 Branch を以前使用していた開発ブランチ（例: `refactor/modular-structure`）へ戻す。 `main` への統合は、iPhone Safariで描画・タッチ・住人行動・施設利用・保存復元の確認が終わるまで行わない。

## 現在の注意点
新エンジンはまだ比較プレビュー段階。地面・道・水面と個別オブジェクトを独立して描く新構造は動作するが、旧背景の絵作りと完全に同じ品質になったかは、実際のiPhone画面での比較が必要。確認前に完成扱い・本番切替はしない。
