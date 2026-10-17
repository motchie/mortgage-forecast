# グラフのアクセシビリティ：候補比較

調査日：2026年10月17日。公式資料に基づく比較であり、NVDA等での実機比較は未実施。
比較後、AG Charts Community 14.2.0へ置き換えた。残高推移・月返済額推移・一定金利の感応度グラフで使用する。

| 候補 | 公式資料で確認できる機能 | このプロジェクトでの評価 |
| --- | --- | --- |
| Recharts（現行） | v3はaccessibilityLayerが既定で有効。左右キーで点を移動し、標準Tooltipのライブ領域で読み上げる | 移行不要。現在のrole="img"によるラッパーと内部の操作可能なグラフの関係、日本語の読み上げを実機で点検する価値がある |
| AG Charts | Tab・矢印・Home/End等で移動。フォーカス要素を読み上げる。NVDA・JAWS・Narrator・VoiceOverを試験対象として記載 | OSS継続を重視する場合の試作第一候補。CommunityはMIT、Enterpriseは別契約。公式例にはEnterprise機能も含まれるので、折れ線・階段線・必要な操作がCommunityだけで成立するか試作で確認する |
| Highcharts | Accessibility moduleによるキーボード操作、スクリーンリーダー対応、読み上げ文の翻訳。音によるグラフ表現も用意 | アクセシビリティ機能の幅を優先する場合の有力候補。独自ライセンスのため、private利用と公開OSS配布それぞれの条件確認が必要 |
| Chart.js | canvasにARIAまたは代替コンテンツを付ける方式 | 今回の「グラフ自体の操作・読み上げを充実させる」目的では優先度を下げる |

## 次の比較試作で確認すること

- 同じ住宅ローンデータで残高推移と段階的な月返済額を表示する。
- Tabで入り、年・シナリオ・金額を矢印キーで確認し、Tabで抜けられる。
- NVDAと実際のブラウザーで、日本語の金額・日付・系列名を理解できる。
- 数百の月次点がある場合の移動負担、年次表示への切り替えを評価する。
- ライト・ダーク・強制カラー、200%拡大で線種とフォーカスが区別できる。
- データ表を引き続き提供し、グラフを使わなくても同じ情報へ到達できる。
- ライブラリの機能だけでWCAG適合とは判定しない。

## 参照資料

- [Recharts Accessibility](https://github.com/recharts/recharts/blob/main/storybook/stories/API/Accessibility.mdx)
- [AG Charts Accessibility](https://www.ag-grid.com/charts/react/accessibility/)
- [AG Chartsライセンス](https://github.com/ag-grid/ag-charts/blob/latest/LICENSE.txt)
- [Highcharts Accessibility機能](https://www.highcharts.com/docs/accessibility/accessibility-module-feature-overview)
- [Highcharts React Accessibility](https://www.highcharts.com/docs/react/components/modules/accessibility)
- [Highcharts EULA](https://shop.highcharts.com/license-eula)
- [Chart.js Accessibility](https://www.chartjs.org/docs/latest/general/accessibility.html)

## 採用した実装

- CommunityのLineSeriesModule・NumberAxisModule・LocaleModuleのみ登録する。Enterprise機能は使用しない。
- 主要点は、最初の系列の開始値、全系列の最大値（開始値を超える場合）、各系列の最終値のうち最大の値を選ぶ。同値の最大値は最初に見つかった点を使う。
- 引き出し線とラベルはSVGを重ねて表示。公開APIの軸厚・padding・min/maxを固定し、ResizeObserverで幅を追従させて座標を合わせる。疑似データ系列は追加しない。
- SVGは読み上げ対象から除き、同じ主要点を直下のHTMLリストで提供する。
- 表のみ設定を初期状態として尊重し、「グラフを表示」ボタンでその場で確認できる。
- 月次推移は、各月の値を次の月まで保持する階段線。データ表と計算結果は変更しない。
- グラフは最小幅660pxの領域内で横スクロールする。ページ全体を横スクロールさせない。
- 横軸は年を簡潔に表示し、その年に迎える年齢は引き続きデータ表に表示する。
- バンドルはRechartsより大きい（初期確認時のグラフチャンクgzipは約360kB）。グラフ部分の遅延読み込みを維持する。

AG Charts内部DOM・Canvasへの自動検査とキーボード操作を確認しているが、NVDA等の実機比較は引き続き未実施。
