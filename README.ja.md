<div align="center">

# EnderStyle

⋞Galactic-Shrine⋟ による HTML5、SCSS、ネイティブ JavaScript のフロントエンドフレームワーク。

[![License: MIT](https://img.shields.io/badge/license-MIT-6f42c1.svg)](https://github.com/Galactic-Shrine/EnderStyle/blob/master/LICENSE) [![GitHub Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle)](https://github.com/Galactic-Shrine/EnderStyle/stargazers) [![npm alpha](https://img.shields.io/npm/v/@galactic-shrine/ender-style/alpha)](https://www.npmjs.com/package/@galactic-shrine/ender-style)

[公式サイト](https://enderstyle.galactic-shrine.com/) · [GitHub リポジトリ](https://github.com/Galactic-Shrine/EnderStyle) · [npm パッケージ](https://www.npmjs.com/package/@galactic-shrine/ender-style/v/1.0.0-alpha.3) · [Packagist](https://packagist.org/packages/galactic-shrine/ender-style) · [alpha.3 リリース](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

</div>

---

## README の言語

[Français](README.md) · [English](README.en.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · **日本語**

EnderStyle は Ender Framework を補完するフレームワークですが、レンダリングエンジンには依存しません。静的ページ、PHP アプリケーション、Odyssey、その他のテンプレートエンジンでも使用できます。セマンティック HTML、プログレッシブエンハンスメント、独立したモジュールを重視し、jQuery は不要です。

**このドキュメントの対象バージョン：** 1.0.0-alpha.3（プレリリース）。インストールする前に、選択した配布チャネルでこのバージョンが利用可能か確認してください。以前に公開されたプレリリース 1.0.0-alpha.2 は引き続き利用できます。安定版までに API が変更される可能性があります。

## 目次

- [機能](#機能)
- [インストール](#インストール)
- [使い方](#使い方)
- [Sass のカスタマイズ](#sass-のカスタマイズ)
- [ドキュメントと変更履歴](#ドキュメントと変更履歴)
- [開発](#開発)
- [コントリビューション](#コントリビューション)
- [ライセンス](#ライセンス)

## 機能

このプレリリース alpha.3 の機能：

- **レイアウトとテーマ：** 既定で 12 カラムのレスポンシブ CSS Grid、6 段階のレスポンシブ設定、入れ子グリッド、ユーティリティ、アプリケーションレイアウト、サイズ変更可能なパネル。ライト、ダーク、システム、Ender の各テーマ。
- **ナビゲーション：** 25 種類のナビゲーションバー、ドロップダウン、サイドバー、ドロワー、パンくずリスト、ページネーション、タブ、ScrollSpy、アンカーナビゲーション、コンテキストメニュー。
- **フォーム：** ネイティブ HTML コントロール、アコーディオン、ステップ式フォーム、補完入力、検索可能な複数選択、ファイルのドラッグ＆ドロップと選択、日付、期間、数量、パスワード、ワンタイムコード、検証、繰り返しフィールド、条件付きフィールド。
- **コンポーネントと操作：** ボタン、カード、リスト、アバター、ソート可能な表と固定部分付きの表、アラート、トースト、ダイアログ、ツールチップ、進捗、メーター、スケルトンローダー、タイムライン、評価、コマンドパレット、インライン編集、コピー。
- **メディア：** アスペクト比、ギャラリー、画像比較、ネイティブの画像拡大表示、9 種類のカルーセル（固定例 8 個と設定ツール 1 個）。
- **カスタマイズとリソース：** 独立した JavaScript モジュール 44 個と統合エントリーポイント、公開 Sass オプション 611 個、輪郭と塗りつぶしの 2 種類を持つオリジナルのピクトグラム 1,050 種類（SVG ファイル 2,100 個、スプライト、旗、ブランド素材を除く）。

## インストール

### npm

このバージョンが npm で利用可能になったら、プロジェクトにインストールします。

```sh
npm install --save-exact @galactic-shrine/ender-style@1.0.0-alpha.3
```

### Composer

このバージョンが Packagist に登録されたら、Composer プロジェクトに配布版をインストールします。

```sh
composer require galactic-shrine/ender-style:1.0.0-alpha.3 --prefer-dist
```

### GitHub ZIP

GitHub のリリースが利用可能になったら、配布アーカイブと SHA-256 チェックサムをダウンロードします。ユーザー向けパッケージにサイトのソースや開発ツールは含まれません。

[配布アーカイブとチェックサム](https://github.com/Galactic-Shrine/EnderStyle/releases/tag/v1.0.0-alpha.3)

npm または Composer でインストールした後、Web リソースに必要な `Dist/` ディレクトリのみを公開し、相対パスを保持します。例えば、次のようにアプリケーションに合わせて配置してください。

```text
node_modules/@galactic-shrine/ender-style/Dist/ → public/assets/enderstyle/Dist/
vendor/galactic-shrine/ender-style/Dist/         → public/assets/enderstyle/Dist/
```

公開ドキュメントルートに `node_modules/` や `vendor/` をそのまま公開しないでください。ライセンス表記を保持し、各素材の利用条件を守ってください。

## 使い方

ビルドツールを使わずに開始するには、jsDelivr でファイルが利用可能になった後、バージョンを指定して CSS と JavaScript バンドルを読み込みます。

```html
<!doctype html>
<html lang="ja" data-es-theme="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>EnderStyle の例</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Css/EnderStyle.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/@galactic-shrine/ender-style@1.0.0-alpha.3/Dist/Js/EnderStyle.min.js"></script>
</head>
<body class="es-surface">
  <main class="es-container es-p-4">
    <details class="es-dropdown" data-es-dropdown>
      <summary>メニューの例</summary>
      <div class="es-dropdown__panel">
        <a class="es-dropdown__item" href="#example">項目</a>
      </div>
    </details>
    <p id="example">EnderStyle</p>
  </main>
</body>
</html>
```

`Dist/` のローカルコピーを使用する場合は、2 つの CDN URL を公開ディレクトリ内の `Dist/Css/EnderStyle.min.css` と `Dist/Js/EnderStyle.min.js` へのパスに置き換えます。

従来のバンドルを使わず、必要な ES モジュールだけを読み込むこともできます。ネイティブ import map の例です（HTTP または HTTPS でページを配信してください）。

```html
<link rel="stylesheet" href="./assets/enderstyle/Dist/Css/EnderStyle.min.css">
<script type="importmap">
{
  "imports": {
    "enderstyle": "./assets/enderstyle/Dist/Js/Modules/EnderStyle.mjs",
    "enderstyle/": "./assets/enderstyle/Dist/Js/Modules/"
  }
}
</script>
<script type="module">
  import "enderstyle/Dropdown.mjs";
</script>
```

## Sass のカスタマイズ

公開オプションには `config-` と `grid-` のプレフィックスがあります。プロジェクトに `theme.scss` を作成します。

```scss
@use "EnderStyle" with (
  $grid-columns: 12,
  $grid-gap: .75rem,
  $config-font-family: (system-ui, sans-serif)
);
```

必要に応じて Sass をインストールし、npm パッケージのソースパスを指定してコンパイルします。この例では `Dist/` がすでに `public/assets/enderstyle/Dist/` にコピーされているものとします。リソースの相対 URL を保持するため、生成ファイルはその `Css/` ディレクトリに配置します。

```sh
npm install --save-dev sass
npx sass --load-path=node_modules/@galactic-shrine/ender-style/Src/Scss theme.scss public/assets/enderstyle/Dist/Css/EnderStyle-custom.css
```

CSS 変数を使用すれば、再コンパイルせずに色やテーマを変更できます。Webpack 連携、Sass オプション、import map に関しては、使用するバージョンのガイドを参照してください。

## ドキュメントと変更履歴

公式サイトのドキュメントは、フランス語、英語、スペイン語、ポルトガル語の 4 言語でバージョン管理されています。このプレリリースは各言語 94 ページで、コンポーネントの説明、ギャラリー、コピー可能なコード例が含まれています。旧バージョンの内容も保持されます。

alpha.3 のバージョン別ドキュメント（このバージョンのデプロイ後にリンクが利用可能になります）：

[Français](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/) · [English](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/) · [Español](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/es/) · [Português](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/pt/)

[Installation](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/installation.html) · [JavaScript modules](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/javascript.html) · [Sass guide](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/scss-guide.html) · [Composer](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/composer.html) · [Webpack](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/webpack.html) · [Migration](https://enderstyle.galactic-shrine.com/versions/1.0.0-alpha.3/en/migration.html)

各言語の変更履歴：

[Français](CHANGELOG.md) · [English](CHANGELOG.en.md) · [Español](CHANGELOG.es.md) · [Português](CHANGELOG.pt.md) · [Italiano](CHANGELOG.it.md) · [日本語](CHANGELOG.ja.md)

## 開発

ソースの開発には Git、Node.js 24、npm、Python 3.13（CI と同様にサイト生成と Python テストで使用）を使用します。

```text
EnderStyle/
├── Dist/              # 配布ファイル：CSS、JavaScript、画像、フォント
├── Src/
│   ├── Scss/          # モジュール化された SCSS ソース
│   ├── Js/            # JavaScript ソース
│   └── Icons/         # アイコンカタログとライセンス表記
├── Demo/              # 動作確認用ページとデモ
├── Site/              # サイト生成プログラムと翻訳
├── Scripts/          # ビルドと配布ツール
├── Tests/            # 単体・ブラウザー・サイトテスト
└── .github/workflows/ # GitHub Actions ワークフロー
```

再現可能なビルドと Node テスト：

```sh
git clone https://github.com/Galactic-Shrine/EnderStyle.git
cd EnderStyle
npm ci --ignore-scripts
npm run build
npm test
```

ドキュメントの生成と検証を行い、必要に応じてローカルサーバーを起動します。

```sh
npm run site:build
npm run site:check
npm run site:serve
```

ブラウザーテストでは、環境に必要な Playwright ブラウザー（テスト設定に応じて Chromium、Windows では Edge）をインストールしてから、次のコマンドを実行します。

```sh
npx playwright install chromium
npm run test:browser
```

VS Code のオプション拡張機能 Live Sass Compile（`glenn2223.live-sass`）は、`EnderStyle.scss`、`EnderStyle-Construction.scss`、`EnderStyle-ShrineSans.scss` の 3 つの SCSS エントリーポイントを `Dist/Css/` に出力するよう設定されています。スタイル編集に便利ですが、JavaScript、ソースマップ、SVG も生成する `npm run build` の代わりにはなりません。

公式配布では署名済みタグと検証済みバージョンを使用します。GitHub Actions は Trusted Publishing（OIDC）経由の npm 配布を準備し、Packagist/Composer の索引登録を検証し、GitHub Pages を個別にデプロイします。ローカルでの準備やビルドではパッケージは公開されません。

## コントリビューション

コントリビューションや問題報告を歓迎します。変更に対応するテストとドキュメントを追加し、ネイティブコンポーネントとの互換性とライセンス表記を維持したうえで、GitHub で Issue または Pull Request を作成してください。

[問題を報告](https://github.com/Galactic-Shrine/EnderStyle/issues) · [Pull Request を作成](https://github.com/Galactic-Shrine/EnderStyle/pulls)

## ライセンス

- EnderStyle のオリジナルコードは [MIT ライセンス](LICENSE) で配布されています。
- 旗の SVG 556 個（278 種、1×1 と 4×3 の形式）は flag-icons 7.10.0 に由来し、その独立した MIT ライセンスに従います。 [旗のライセンス](Dist/Images/Flags/LICENSE.flag-icons.txt) · [旗の出典](Dist/Images/Flags/ORIGIN.txt).
- 第三者のブランドや技術の素材にはそれぞれ独自のライセンスが適用され、各権利者に帰属します。提携関係を示すものではありません。 [ブランド素材の表記](Dist/Images/Brands/NOTICE.txt) · [Flat ブランド素材の表記](Dist/Images/Brands/Flat/NOTICE.txt).
- Shrine Sans は任意です（既定ではシステムフォントを使用します）。独自のライセンスによりサイトやアプリケーションの文字表示に使用できますが、フォントファイルの改変や再配布は禁止されています。 [Shrine Sans ライセンス](Dist/Fonts/ShrineSans/LICENSE.txt).

作者：⋞Galactic-Shrine⋟ とそのコミュニティ。
