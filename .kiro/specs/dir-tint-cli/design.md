# Design Document

## Overview

**Purpose**: dir-tint は、プロジェクトディレクトリごとにターミナルの背景色・前景色・タイトルを自動で切り替えるCLIツールを提供する。複数プロジェクトを並行開発するエンジニアが、ターミナルウィンドウを視覚的に即座に識別できるようにする。

**Users**: ターミナルヘビーユーザー（特にGhostty / kitty / WezTerm / iTerm2利用者）が、`cd` によるディレクトリ移動時のワークスペース自動識別に利用する。

**Impact**: `.ghostty-theme` メタデータファイルとシェルフックにより、手動設定なしでターミナルの外観がプロジェクト単位で自動切替される環境を構築する。

### Goals
- 対話的UIによる直感的なカラー設定体験
- zsh / fish / bash への自動フックインストール（冪等性担保）
- tmux DCS passthrough を含むOSCシーケンス制御
- プリセットテーマとカスタムカラーの両方をサポート
- npm / npx によるグローバル配布

### Non-Goals
- GUIベースのカラーピッカー（ターミナル内の対話UIのみ）
- ターミナルエミュレータ固有APIの利用（xterm互換OSCのみ使用）
- `.ghostty-theme` のリモート同期・共有機能
- カーソル移動中のリアルタイムプレビュー（MVP後の拡張として検討）

## Architecture

### Architecture Pattern & Boundary Map

```mermaid
graph TD
    subgraph CLI Layer
        EP[src/index.ts<br/>エントリポイント / cac ルーター]
        CMD_INIT[commands/init.ts]
        CMD_SET[commands/set.ts]
        CMD_PRESET[commands/preset.ts]
        CMD_CLEAR[commands/clear.ts]
    end

    subgraph Core Layer
        THEME[core/theme.ts<br/>テーマファイル読み書き]
        SHELL[core/shell.ts<br/>シェルフック生成]
        PRESET[core/presets.ts<br/>プリセット管理]
    end

    subgraph Utils Layer
        OSC[utils/osc.ts<br/>OSCシーケンス発行]
        GIT[utils/git.ts<br/>gitリポジトリ検出]
        COLOR[utils/color.ts<br/>カラーバリデーション]
    end

    EP --> CMD_INIT
    EP --> CMD_SET
    EP --> CMD_PRESET
    EP --> CMD_CLEAR

    CMD_INIT --> SHELL
    CMD_SET --> THEME
    CMD_SET --> OSC
    CMD_SET --> PRESET
    CMD_PRESET --> THEME
    CMD_PRESET --> OSC
    CMD_PRESET --> PRESET
    CMD_CLEAR --> THEME
    CMD_CLEAR --> OSC

    SHELL --> OSC
    THEME --> GIT
    THEME --> COLOR
    PRESET --> COLOR
```

**Architecture Integration**:
- 選択パターン: レイヤードアーキテクチャ（CLI → Core → Utils）。CLIツールとして適切なシンプルさと関心の分離を実現
- ドメイン境界: コマンドハンドラはUI/対話のみ担当、ビジネスロジックはCoreに集約、副作用（stdout/fs）はUtilsに分離
- 新コンポーネントの根拠: 各コマンドが独立したハンドラを持つことで、テスタビリティと拡張性を確保

### Technology Stack

| Layer | Choice / Version | Role in Feature | Notes |
|-------|------------------|-----------------|-------|
| Language | TypeScript 5.x | 型安全なCLI開発 | strict mode 有効 |
| Runtime | Node.js 20+ LTS | CLI実行環境 | ESM形式 |
| CLI Framework | cac ^6 | コマンドルーティング・引数パース | 軽量でAPIがシンプル |
| Interactive UI | @clack/prompts ^0.9 | 対話的プロンプト（select/text/confirm） | モダンなCLI UX |
| Build | tsup ^8 | TypeScript → ESMバンドル | ゼロコンフィグ |
| Test | vitest ^3 | ユニット・統合テスト | 高速、モック充実 |
| Linter | eslint + prettier | コード品質 | |

## System Flows

### `dir-tint set` コマンドフロー

```mermaid
sequenceDiagram
    actor User
    participant CLI as set.ts
    participant Preset as presets.ts
    participant Theme as theme.ts
    participant OSC as osc.ts
    participant FS as File System

    User->>CLI: dir-tint set [color]
    alt 引数にHEXカラーあり
        CLI->>CLI: カラーバリデーション
    else 引数なし（対話モード）
        CLI->>Preset: プリセット一覧取得
        Preset-->>CLI: カラーオプション配列
        CLI->>User: select プロンプト表示
        User-->>CLI: カラー選択 or カスタム入力
    end
    CLI->>Theme: writeThemeFile(dir, options)
    Theme->>FS: .ghostty-theme 書き込み
    CLI->>OSC: setBgColor(hex)
    OSC->>OSC: process.stdout.write(OSC 11)
    CLI->>User: 完了メッセージ
```

### `dir-tint init` コマンドフロー

```mermaid
sequenceDiagram
    actor User
    participant CLI as init.ts
    participant Shell as shell.ts
    participant FS as File System

    User->>CLI: dir-tint init
    CLI->>CLI: $SHELL 検知
    CLI->>User: confirm プロンプト
    User-->>CLI: 承認
    CLI->>Shell: getHookScript(shellType)
    Shell-->>CLI: フックスクリプト文字列
    CLI->>FS: RC ファイル読み込み
    alt フック未インストール
        CLI->>FS: RC ファイルに追記
    else フック既存
        CLI->>User: 設定済み通知
    end
    CLI->>User: gitignore 追加オプション提示
    alt ユーザーが承認
        CLI->>FS: ~/.config/git/ignore に追記
    end
    CLI->>User: 完了メッセージ
```

## Requirements Traceability

| Requirement | Summary | Components | Interfaces | Flows |
|-------------|---------|------------|------------|-------|
| 1.1-1.7 | シェルフック初期セットアップ | init.ts, shell.ts | ShellHookGenerator | init フロー |
| 2.1-2.7 | 対話的カラー設定 | set.ts, theme.ts, osc.ts, presets.ts | ThemeWriter, OscEmitter | set フロー |
| 3.1-3.4 | プリセットテーマ管理 | preset.ts, presets.ts, theme.ts | PresetRegistry | set フロー応用 |
| 4.1-4.3 | 設定解除 | clear.ts, theme.ts, osc.ts | ThemeWriter, OscEmitter | — |
| 5.1-5.4 | テーマファイル仕様 | theme.ts | ThemeFile型 | — |
| 6.1-6.3 | OSCシーケンス制御 | osc.ts | OscEmitter | 全コマンド共通 |
| 7.1-7.4 | シェルフック動作仕様 | shell.ts | — | シェルスクリプト内 |
| 8.1-8.3 | グローバル配布 | index.ts, package.json | cac CLI定義 | — |

## Components and Interfaces

| Component | Domain/Layer | Intent | Req Coverage | Key Dependencies | Contracts |
|-----------|--------------|--------|--------------|------------------|-----------|
| index.ts | CLI | エントリポイント・コマンドルーティング | 8 | cac (P0) | — |
| commands/init.ts | CLI | シェルフック自動セットアップ | 1 | shell.ts (P0), @clack/prompts (P0) | — |
| commands/set.ts | CLI | 対話的カラー設定 | 2 | theme.ts (P0), osc.ts (P0), presets.ts (P1) | — |
| commands/preset.ts | CLI | プリセットテーマ適用 | 3 | presets.ts (P0), theme.ts (P0), osc.ts (P0) | — |
| commands/clear.ts | CLI | 設定解除 | 4 | theme.ts (P0), osc.ts (P0) | — |
| core/theme.ts | Core | テーマファイルの読み書き・パース | 5 | git.ts (P1), color.ts (P1) | Service |
| core/shell.ts | Core | シェル別フックスクリプト生成 | 1, 7 | — | Service |
| core/presets.ts | Core | プリセット管理・ロード | 3 | color.ts (P1) | Service |
| utils/osc.ts | Utils | OSCエスケープシーケンス発行 | 6 | — | Service |
| utils/git.ts | Utils | gitリポジトリルート検出 | 2.5, 7 | — | Service |
| utils/color.ts | Utils | HEXカラーバリデーション | 2.4 | — | Service |

### Core Layer

#### core/theme.ts

| Field | Detail |
|-------|--------|
| Intent | `.ghostty-theme` ファイルの生成・読み込み・パースを担当 |
| Requirements | 2.5, 4.1, 5.1-5.4 |

**Responsibilities & Constraints**
- テーマファイルの `key=value` 形式での読み書き
- コメント行（`#` 始まり）のスキップ処理
- gitリポジトリルートへの書き込みパス解決

**Dependencies**
- Outbound: utils/git.ts — リポジトリルート特定 (P1)
- Outbound: utils/color.ts — カラーバリデーション (P1)
- External: node:fs — ファイルI/O (P0)

##### Service Interface
```typescript
interface ThemeOptions {
  bg?: string;       // #RRGGBB
  fg?: string;       // #RRGGBB
  title?: string;
}

interface ThemeFile {
  bg?: string;
  fg?: string;
  title?: string;
}

// テーマファイルを書き込む
function writeThemeFile(dir: string, options: ThemeOptions): void;

// テーマファイルを読み込む（存在しない場合 null）
function readThemeFile(filePath: string): ThemeFile | null;

// テーマファイルを削除する（存在しない場合 false）
function removeThemeFile(dir: string): boolean;

// テーマファイルのパスを解決する（git root or cwd）
function resolveThemePath(dir: string): string;
```
- Preconditions: `dir` は有効なディレクトリパス
- Postconditions: ファイル書き込み後、`key=value` 形式で永続化される
- Invariants: すべてのキーはオプショナル、コメントヘッダー必須

#### core/shell.ts

| Field | Detail |
|-------|--------|
| Intent | シェル種別に応じたフックスクリプトの生成と、RCファイルへの安全な追記 |
| Requirements | 1.1-1.7, 7.1-7.4 |

**Responsibilities & Constraints**
- `$SHELL` 環境変数からシェル種別を判定
- zsh / fish / bash 用のフックスクリプトテンプレートを保持
- 冪等性: マーカーコメントによる既存フック検出
- RCファイルへの追記（重複防止）

**Dependencies**
- External: node:fs — ファイルI/O (P0)
- External: node:os — ホームディレクトリ取得 (P0)

##### Service Interface
```typescript
type ShellType = 'zsh' | 'fish' | 'bash';

// 現在のシェル種別を検出
function detectShell(): ShellType | null;

// 指定シェル用のフックスクリプトを取得
function getHookScript(shell: ShellType): string;

// RCファイルのパスを取得
function getRcPath(shell: ShellType): string;

// フックがインストール済みか確認
function isHookInstalled(shell: ShellType): boolean;

// フックをRCファイルに追記
function installHook(shell: ShellType): { success: boolean; path: string };

// グローバルgitignoreに .ghostty-theme を追加
function addToGlobalGitignore(): { success: boolean; path: string };
```
- Preconditions: RCファイルの親ディレクトリが存在する
- Postconditions: フックスクリプトがRCファイル末尾に追記される
- Invariants: マーカーコメント `# ── dir-tint` で囲まれたブロックは1つのみ

#### core/presets.ts

| Field | Detail |
|-------|--------|
| Intent | 組み込みプリセットとユーザーカスタムプリセットの統合管理 |
| Requirements | 3.1-3.4 |

**Responsibilities & Constraints**
- デフォルトプリセットの内蔵定義
- `~/.config/dir-tint/presets.json` からのカスタムプリセット読み込み
- プリセット名による検索・一覧取得

**Dependencies**
- Outbound: utils/color.ts — カスタムプリセットのバリデーション (P1)
- External: node:fs — カスタムプリセットファイル読み込み (P1)

##### Service Interface
```typescript
interface Preset {
  name: string;       // 識別名（例: "infra", "frontend"）
  label: string;      // 表示名（例: "インフラ/クラウド - Deep Navy"）
  hint: string;       // 説明（例: "信頼感のある深い紺"）
  bg: string;         // #RRGGBB
  fg?: string;        // #RRGGBB（オプション）
}

// 全プリセット（組み込み + カスタム）を取得
function getAllPresets(): Preset[];

// 名前でプリセットを検索
function findPreset(name: string): Preset | undefined;

// @clack/prompts の select 用オプション配列を生成
function toSelectOptions(): Array<{ value: string; label: string; hint: string }>;
```

### Utils Layer

#### utils/osc.ts

| Field | Detail |
|-------|--------|
| Intent | OSCエスケープシーケンスの生成と、tmux DCS passthrough対応の発行 |
| Requirements | 6.1-6.3 |

**Responsibilities & Constraints**
- OSC 0/10/11/110/111 のシーケンス生成
- `$TMUX` 環境変数によるtmuxセッション検出
- tmux内ではDCS passthroughでラップ（ESC文字の二重化）

##### Service Interface
```typescript
// 背景色を設定（OSC 11）
function setBgColor(hex: string): void;

// 前景色を設定（OSC 10）
function setFgColor(hex: string): void;

// ウィンドウタイトルを設定（OSC 0）
function setTitle(title: string): void;

// 背景色をデフォルトにリセット（OSC 111）
function resetBgColor(): void;

// 前景色をデフォルトにリセット（OSC 110）
function resetFgColor(): void;

// 全てをデフォルトにリセット
function resetAll(): void;
```
- Invariants: tmux検出は各呼び出し時に `process.env.TMUX` を参照

#### utils/git.ts

| Field | Detail |
|-------|--------|
| Intent | gitリポジトリルートディレクトリの検出 |
| Requirements | 2.5, 7.1-7.2 |

##### Service Interface
```typescript
// カレントディレクトリからgitリポジトリルートを取得（非git環境はnull）
function getGitRoot(cwd?: string): string | null;
```
- `child_process.execSync` で `git rev-parse --show-toplevel` を実行

#### utils/color.ts

| Field | Detail |
|-------|--------|
| Intent | HEXカラーコードのバリデーション |
| Requirements | 2.4 |

##### Service Interface
```typescript
// #RRGGBB 形式のバリデーション
function isValidHex(color: string): boolean;

// バリデーション付きパース（エラーメッセージ返却）
function validateHexColor(color: string): string | undefined;
```

## Data Models

### Domain Model

```mermaid
classDiagram
    class ThemeFile {
        +string? bg
        +string? fg
        +string? title
    }

    class Preset {
        +string name
        +string label
        +string hint
        +string bg
        +string? fg
    }

    class ShellConfig {
        +ShellType type
        +string rcPath
        +string hookScript
        +boolean installed
    }

    ThemeFile <.. Preset : 生成元
```

### Physical Data Model

#### `.ghostty-theme` ファイル形式
```
# Generated by dir-tint
bg=#0d1b2a
fg=#e0e1dd
title=☁️ micro-paas
```
- 改行区切りの `key=value` テキストファイル
- `#` 始まりはコメント行
- キーの順序は不問、すべてオプショナル

#### `~/.config/dir-tint/presets.json` 形式
```json
[
  {
    "name": "my-project",
    "label": "My Project - Custom Blue",
    "hint": "自分のプロジェクト用",
    "bg": "#0a1628"
  }
]
```

## Error Handling

### Error Strategy
CLIツールとして、ユーザーに明確なフィードバックを返すことを優先する。致命的エラーは `process.exit(1)` で終了し、回復可能なエラーはユーザーに選択肢を提示する。

### Error Categories and Responses

**User Errors**:
- 無効なHEXカラー入力 → バリデーションメッセージ表示、再入力プロンプト（Req 2.4）
- `.ghostty-theme` 未存在での `clear` → 「設定ファイルが見つかりません」通知（Req 4.3）
- 非対応シェル → 対応シェル一覧と手動セットアップ案内（Req 1.7）

**System Errors**:
- ファイル書き込み権限エラー → エラーメッセージと手動操作の案内
- git コマンド未インストール → gitなし環境ではカレントディレクトリに書き込み
- RCファイル不存在 → 新規作成して追記

**操作キャンセル**:
- Ctrl+C / isCancel → `resetBgColor()` 呼び出し後、`process.exit(0)` で安全終了（Req 2.7）

## Testing Strategy

### Unit Tests
- `core/theme.ts`: テーマファイルの書き込み・読み込み・パース・削除
- `core/shell.ts`: シェル種別検出、フックスクリプト生成、冪等性チェック
- `core/presets.ts`: デフォルトプリセット取得、カスタムプリセットマージ
- `utils/osc.ts`: OSCシーケンス生成（通常・tmux DCS passthrough）
- `utils/color.ts`: HEXカラーバリデーション（正常値・異常値）

### Integration Tests
- `init` コマンド: RCファイルへのフック追記と冪等性確認
- `set` コマンド: テーマファイル生成とOSCシーケンス発行の連携
- `preset` コマンド: プリセット選択からテーマファイル生成までの一連フロー
- `clear` コマンド: テーマファイル削除とリセットシーケンス発行

### テスト方針
- `process.stdout.write` のモック化によるOSCシーケンス出力の検証
- `memfs` または一時ディレクトリによるファイルI/Oの分離テスト
- `process.env` のモック化によるシェル種別・tmux検出テスト
