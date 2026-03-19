# Requirements Document

## Introduction
dir-tint は、プロジェクトディレクトリごとにターミナルの背景色・前景色・タイトルを自動で切り替えるNode.js（TypeScript）製CLIツールである。`.ghostty-theme` ファイルをメタデータとして利用し、OSCエスケープシーケンスによりGhosttyをはじめとするxterm互換ターミナルの外観をリアルタイムに変更する。複数プロジェクトを並行開発するエンジニアが、ターミナルウィンドウを一目で識別できるようにすることを目的とする。

## Requirements

### Requirement 1: シェルフック初期セットアップ（`init` コマンド）
**Objective:** As a 開発者, I want シェルのフック関数を自動でセットアップしたい, so that ディレクトリ移動時にテーマが自動適用される環境を簡単に構築できる

#### Acceptance Criteria
1. When ユーザーが `dir-tint init` を実行した場合, the dir-tint CLI shall 環境変数 `$SHELL` からユーザーのシェル種別（zsh / fish / bash）を検知する
2. When シェル種別が zsh と判定された場合, the dir-tint CLI shall `~/.zshrc` にディレクトリ移動検知フック（`chpwd_functions`）を追記する
3. When シェル種別が fish と判定された場合, the dir-tint CLI shall `~/.config/fish/conf.d/dir-tint.fish` にPWD変数監視フック（`--on-variable PWD`）を作成する
4. When シェル種別が bash と判定された場合, the dir-tint CLI shall `~/.bashrc` に `PROMPT_COMMAND` を利用したフックを追記する
5. While フックスクリプトがすでに追記済みの場合, the dir-tint CLI shall 重複追記をスキップし、設定済みである旨をユーザーに通知する（冪等性の担保）
6. When `init` コマンドが正常完了した場合, the dir-tint CLI shall `~/.config/git/ignore` に `.ghostty-theme` を追記するオプションをユーザーに提示する
7. If サポート対象外のシェルが検出された場合, the dir-tint CLI shall 対応シェル一覧を表示し、手動セットアップの案内を行う

### Requirement 2: 対話的カラー設定（`set` コマンド）
**Objective:** As a 開発者, I want 対話的にプロジェクトの背景色を選択・設定したい, so that 直感的な操作でワークスペースをカラーリングできる

#### Acceptance Criteria
1. When ユーザーが `dir-tint set` を引数なしで実行した場合, the dir-tint CLI shall プリセットカラーパレットを対話的に表示し、矢印キーで選択できるUIを提供する
2. When ユーザーが `dir-tint set <HEXカラー>` を引数付きで実行した場合, the dir-tint CLI shall 指定されたHEXカラーコードを直接適用する
3. When ユーザーがプリセットから「カスタムカラー入力」を選択した場合, the dir-tint CLI shall `#RRGGBB` 形式のHEXカラーコード入力プロンプトを表示する
4. If 入力されたカラーコードが `#RRGGBB` 形式に一致しない場合, the dir-tint CLI shall バリデーションエラーメッセージを表示し、再入力を求める
5. When カラーが決定された場合, the dir-tint CLI shall カレントディレクトリ（またはgitリポジトリルート）に `.ghostty-theme` ファイルを生成する
6. When カラーが決定された場合, the dir-tint CLI shall OSC 11 エスケープシーケンスを発行し、現在のターミナル背景色を即座に変更する
7. When ユーザーが操作をキャンセル（Ctrl+C）した場合, the dir-tint CLI shall 背景色をデフォルトにリセットし、安全に終了する

### Requirement 3: プリセットテーマ管理（`preset` コマンド）
**Objective:** As a 開発者, I want 技術スタックやプロジェクト種別に基づくプリセットテーマを適用したい, so that 毎回色を考える手間なくプロジェクトを色分けできる

#### Acceptance Criteria
1. The dir-tint CLI shall 以下のカテゴリに基づくデフォルトプリセットカラーを内蔵する：インフラ/クラウド（深い紺）、AI/教育（深い緑）、フロントエンド/クリエイティブ（深い紫）、コンテンツ/執筆（暖かい赤）、データ/分析（深いティール）
2. When ユーザーが `dir-tint preset <プリセット名>` を実行した場合, the dir-tint CLI shall 対応するプリセットカラーで `.ghostty-theme` を生成し、即座にターミナルに適用する
3. When ユーザーが `dir-tint preset` を引数なしで実行した場合, the dir-tint CLI shall 利用可能なプリセット一覧を対話的に表示する
4. Where ユーザーがカスタムプリセット設定ファイル（`~/.config/dir-tint/presets.json`）を配置している場合, the dir-tint CLI shall デフォルトプリセットに加えてカスタムプリセットも読み込む

### Requirement 4: 設定解除（`clear` コマンド）
**Objective:** As a 開発者, I want ディレクトリのカラー設定を簡単に解除したい, so that 不要になったテーマをクリーンアップできる

#### Acceptance Criteria
1. When ユーザーが `dir-tint clear` を実行した場合, the dir-tint CLI shall カレントディレクトリの `.ghostty-theme` ファイルを削除する
2. When `.ghostty-theme` が正常に削除された場合, the dir-tint CLI shall OSC 111 / OSC 110 エスケープシーケンスを発行し、背景色・前景色をデフォルトに戻す
3. If カレントディレクトリに `.ghostty-theme` が存在しない場合, the dir-tint CLI shall 設定ファイルが見つからない旨を通知する

### Requirement 5: `.ghostty-theme` ファイル仕様
**Objective:** As a 開発者, I want 標準化されたテーマファイル形式でプロジェクトの外観設定を管理したい, so that シェルフックが正しくテーマを解釈・適用できる

#### Acceptance Criteria
1. The dir-tint CLI shall `.ghostty-theme` ファイルを `key=value` 形式（改行区切り）で生成する
2. The dir-tint CLI shall 以下のキーをサポートする：`bg`（背景色、`#RRGGBB` 形式）、`fg`（前景色、`#RRGGBB` 形式）、`title`（ウィンドウタイトル文字列）
3. The dir-tint CLI shall すべてのキーをオプショナルとして扱い、指定されたキーのみをファイルに書き込む
4. The dir-tint CLI shall `#` で始まる行をコメントとして扱い、生成時にツール名コメントヘッダーを付与する

### Requirement 6: OSCエスケープシーケンス制御
**Objective:** As a 開発者, I want ターミナルの外観がOSCシーケンスで正しく制御されてほしい, so that Ghosttyを含むxterm互換ターミナルで確実に動作する

#### Acceptance Criteria
1. The dir-tint CLI shall OSC 0（ウィンドウタイトル設定）、OSC 10（前景色設定）、OSC 11（背景色設定）のエスケープシーケンスを発行できる
2. The dir-tint CLI shall OSC 110（前景色リセット）、OSC 111（背景色リセット）のエスケープシーケンスを発行できる
3. While tmux セッション内で実行されている場合（`$TMUX` 環境変数が存在）, the dir-tint CLI shall DCS passthrough（ESC文字の二重化）でOSCシーケンスをラップする

### Requirement 7: シェルフックの動作仕様
**Objective:** As a 開発者, I want ディレクトリ移動時に自動的にテーマが切り替わってほしい, so that 手動操作なしでプロジェクトを視覚的に識別できる

#### Acceptance Criteria
1. When ユーザーがgitリポジトリ配下のディレクトリに `cd` した場合, the シェルフック shall `git rev-parse --show-toplevel` でリポジトリルートを特定し、`.ghostty-theme` を読み込んでOSCシーケンスを発行する
2. When ユーザーがサブディレクトリ（例: `src/components/`）にいる場合, the シェルフック shall リポジトリルートの `.ghostty-theme` を正しく参照する
3. When ユーザーが `.ghostty-theme` が存在しないディレクトリに移動した場合, the シェルフック shall ウィンドウタイトルをディレクトリ名に設定し、背景色・前景色をデフォルトに戻す
4. When シェルが起動した場合, the シェルフック shall 初期カレントディレクトリに対してもテーマ適用を実行する

### Requirement 8: グローバルCLI配布・実行
**Objective:** As a 開発者, I want dir-tint をグローバルコマンドとしてインストール・実行したい, so that どのディレクトリからでも `dir-tint` コマンドを利用できる

#### Acceptance Criteria
1. The dir-tint CLI shall `npm install -g dir-tint` または `npx dir-tint` でグローバル実行可能なパッケージとして配布される
2. The dir-tint CLI shall `dir-tint --help` でコマンド一覧とオプション説明を表示する
3. The dir-tint CLI shall `dir-tint --version` でバージョン情報を表示する
