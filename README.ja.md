<div align="center">

# EnderStyle

### **EnderFramework** のフロントエンドレイヤー

HTML、**SCSS**、JavaScript を使って、モダンでレスポンシブ、モジュール化され、保守しやすい Web インターフェースを構築します。

<br>

[![Repository](https://img.shields.io/badge/GitHub-EnderStyle-181717?style=for-the-badge&logo=github)](https://github.com/Galactic-Shrine/EnderStyle)
[![Stars](https://img.shields.io/github/stars/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/stargazers)
[![Last Commit](https://img.shields.io/github/last-commit/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle/commits)
[![Top Language](https://img.shields.io/github/languages/top/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)
[![Repo Size](https://img.shields.io/github/repo-size/Galactic-Shrine/EnderStyle?style=for-the-badge)](https://github.com/Galactic-Shrine/EnderStyle)

[![SCSS](https://img.shields.io/badge/Style-SCSS-c6538c?style=for-the-badge&logo=sass&logoColor=white)](#-scss-とコンパイル)
[![JavaScript](https://img.shields.io/badge/JavaScript-Frontend-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)](#-技術)
[![Status](https://img.shields.io/badge/Status-開発中-6a5acd?style=for-the-badge)](#-プロジェクトの状態)

</div>

---

## 🌍 言語

- [Français](README.md)
- [English](README.en.md)
- [Español](README.es.md)
- [Italiano](README.it.md)
- **日本語** : `README.ja.md`

---

## 📖 目次

- [✨ 概要](#-概要)
- [🎯 目的](#-目的)
- [🧩 技術](#-技術)
- [📁 プロジェクト構成](#-プロジェクト構成)
- [🎨 SCSS とコンパイル](#-scss-とコンパイル)
- [⚙️ ワークフロー](#️-ワークフロー)
- [🚀 クイックスタート](#-クイックスタート)
- [🧱 設計思想](#-設計思想)
- [🗺️ ロードマップ](#️-ロードマップ)
- [🤝 コントリビューション](#-コントリビューション)
- [👥 作者](#-作者)
- [📄 ライセンス](#-ライセンス)

---

## ✨ 概要

**EnderStyle** は **EnderFramework** の **フロントエンド** レイヤーです。

このプロジェクトは次の要素をまとめています。

- 構造のための **HTML**
- スタイルの設計・整理・保守のための **SCSS**
- クライアント側の動的な振る舞いのための **JavaScript**

目的は、モダンでレスポンシブ、かつ保守しやすい Web インターフェースを構築するための、明確でモジュール化された拡張しやすいフロントエンド基盤を提供することです。

スタイルはプレーンな CSS に直接記述されるのではなく、**SCSS** で開発され、その後配布用の **CSS** にコンパイルされます。

---

## 🎯 目的

EnderStyle は次のことを目的として設計されています。

- 整理されたクリーンなフロントエンド基盤を提供すること
- プロジェクトのビジュアル設定を一元化すること
- スタイル、ヘルパー、コンポーネントの再利用性を高めること
- **SCSS** によって保守を簡単にすること
- 開発用 **ソース** と配布用 **ファイル** を明確に分離すること
- **EnderFramework** ベースのプロジェクトの土台となること

---

## 🧩 技術

このプロジェクトは主に以下を使用します。

- **HTML5**
- **SCSS**
- **CSS** *(SCSS から生成)*
- **JavaScript**

---

## 📁 プロジェクト構成

```text
EnderStyle/
├── .git/
├── .vscode/
├── Dist/
│   ├── Css/
│   ├── Images/
│   └── Js/
├── Src/
│   ├── Configuration/
│   ├── Mixins/
│   └── ...
```

### フォルダー説明

#### `.vscode/`
ローカル開発環境の設定を含みます。特に Visual Studio Code 用の **SCSS** コンパイル設定があります。

#### `Dist/`
配布および最終プロジェクトへの統合に使用するファイルを含みます。

- `Dist/Css/`: SCSS ソースから生成された CSS ファイル
- `Dist/Images/`: 配布用の画像リソース
- `Dist/Js/`: 配布可能な JavaScript ファイル

#### `Src/`
フレームワークの開発ソースを含みます。

- `Src/Scss/Configuration/`: 変数、グローバル設定、SCSS 設定
- `Src/Scss/Mixins/`: 再利用可能な SCSS ミックスイン
- `Src/Scss/...`: その他のモジュール、コンポーネント、パーシャル、スタイルソースファイル

---

## 🎨 SCSS とコンパイル

このプロジェクトのスタイルは、通常の CSS よりもモダンで強力な構造を得るために **SCSS** で開発されています。

### なぜ SCSS なのか？

SCSS により次のことが可能になります。

- **変数**
- **ミックスイン**
- より良いファイル分割
- よりクリーンな構成
- 中規模・大規模プロジェクトでの保守のしやすさ

### このプロジェクトで使用しているコンパイル方法

コンパイルは **Visual Studio Code** と **Live Sass Compiler** 系の拡張機能で行われます。

現在の設定では次のことが可能です。

- 起動時の自動コンパイル
- 以下の生成：
  - `.css`
  - `.min.css`
- `Src/` から `Dist/Css/` への出力
- **ソースマップ** の生成
- 以下のフォルダーの除外：
  - `node_modules`
  - `.vscode`
  - `.git`

### 生成される出力

SCSS ソースファイルから、通常は次の 2 種類が生成されます。

- 標準版：`*.css`
- 圧縮版：`*.min.css`

---

## ⚙️ ワークフロー

基本的な流れは次のとおりです。

1. `Src/` 内でスタイルを開発する
2. 設定、ミックスイン、SCSS モジュールでコードを整理する
3. **VS Code** で自動コンパイルする
4. `Dist/Css/` に CSS ファイルを生成する
5. 配布ファイルを Web プロジェクトで使用する

この分離により、ソース基盤を整理しやすく、配布を分かりやすく保ち、フレームワークの進化もしやすくなります。

---

## 🚀 クイックスタート

### 必要環境

このプロジェクトで作業するには、以下の利用を推奨します。

- **Visual Studio Code**
- **SCSS / Sass** コンパイル拡張機能
- フロントエンドテスト用の最新ブラウザー

### 推奨される使い方

1. **Visual Studio Code** で `EnderStyle` フォルダーを開く
2. **Live Sass Compiler** 系の拡張機能がインストールされていることを確認する
3. `Src/` 内の `.scss` ファイルを編集する
4. 拡張機能により `Dist/Css/` へ自動生成させる

### 現在の設定

このプロジェクトは現在、次のように SCSS ファイルをコンパイルするよう設定されています。

- 標準形式：`expanded`
- 圧縮形式：`compressed`
- 出力先：
  - `/Src` → `/Dist/Css`
- ソースマップ生成：有効
- 起動時の自動コンパイル：有効

---

## 🧱 設計思想

EnderStyle は次の価値を重視しています。

- **モジュール性**
- **明確さ**
- **可読性**
- **再利用性**
- **拡張性**
- **保守性**

目的は単なる CSS ファイル集ではなく、フレームワークベースの Web プロジェクト向けに、一貫性があり長期的に使えるフロントエンド基盤を構築することです。

---

## 🗺️ ロードマップ

今後の改善案：

- 再利用可能な UI コンポーネント
- SCSS ユーティリティヘルパー
- レイアウト / グリッドシステム
- テーマとビジュアルバリエーション
- より詳細な構造ルール
- 技術ドキュメントの強化
- 統合例・デモ例の追加

---

## 🤝 コントリビューション

**EnderStyle** を改善するためのコミュニティからの貢献を歓迎します。

次のような提案が可能です。

- 修正
- 構造改善
- 新しいミックスイン
- インターフェースコンポーネント
- SCSS 最適化
- ドキュメント改善

---

## 👥 作者

**⋞Galactic-Shrine⋟ とそのコミュニティ**

---

## 📄 ライセンス

プロジェクトのライセンスは、**EnderFramework** と **EnderStyle** に対する方針に応じて定義される予定です。

---

<div align="center">

**EnderStyle** · **EnderFramework** · **⋞Galactic-Shrine⋟**

</div>
