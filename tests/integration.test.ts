import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  mkdtempSync,
  realpathSync,
  writeFileSync,
  readFileSync,
  existsSync,
  mkdirSync,
} from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';

// Core modules
import { writeThemeFile, readThemeFile, removeThemeFile } from '../src/core/theme.js';
import { installHook, isHookInstalled, addToGlobalGitignore } from '../src/core/shell.js';
import { findPreset, getAllPresets } from '../src/core/presets.js';
import { setBgColor, resetBgColor, resetAll } from '../src/utils/osc.js';

describe('統合テスト', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-integ-')));
  });

  describe('init コマンド: フック追記と冪等性', () => {
    it('zsh フックを RCファイルに追記し、2回目はスキップする', () => {
      const rcPath = path.join(tmpDir, '.zshrc');
      writeFileSync(rcPath, '# existing config\n');

      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);

      // 1回目: インストール
      expect(isHookInstalled('zsh')).toBe(false);
      const result1 = installHook('zsh');
      expect(result1.success).toBe(true);
      expect(isHookInstalled('zsh')).toBe(true);

      const contentAfterFirst = readFileSync(rcPath, 'utf-8');
      expect(contentAfterFirst).toContain('# existing config');
      expect(contentAfterFirst).toContain('# ── dir-tint');
      expect(contentAfterFirst).toContain('chpwd_functions');

      // 2回目: スキップ（冪等性）
      const result2 = installHook('zsh');
      expect(result2.success).toBe(true);

      const contentAfterSecond = readFileSync(rcPath, 'utf-8');
      const markerCount = (contentAfterSecond.match(/# ── dir-tint/g) || []).length;
      expect(markerCount).toBe(1);

      homedirSpy.mockRestore();
    });
  });

  describe('set コマンド: テーマファイル生成と OSCシーケンス', () => {
    it('テーマファイルを生成し、OSC シーケンスを発行する', () => {
      const writeSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

      writeThemeFile(tmpDir, { bg: '#0d1b2a' });
      setBgColor('#0d1b2a');

      // テーマファイルの検証
      const themePath = path.join(tmpDir, '.ghostty-theme');
      expect(existsSync(themePath)).toBe(true);
      const theme = readThemeFile(themePath);
      expect(theme).toEqual({ bg: '#0d1b2a' });

      // OSC シーケンスの検証
      expect(writeSpy).toHaveBeenCalledWith('\x1b]11;#0d1b2a\x1b\\');

      writeSpy.mockRestore();
    });
  });

  describe('preset コマンド: プリセット適用', () => {
    it('プリセット名でテーマファイルを生成し即時適用する', () => {
      const writeSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

      const preset = findPreset('infra');
      expect(preset).toBeDefined();

      writeThemeFile(tmpDir, { bg: preset!.bg });
      setBgColor(preset!.bg);

      const theme = readThemeFile(path.join(tmpDir, '.ghostty-theme'));
      expect(theme!.bg).toBe('#0d1b2a');
      expect(writeSpy).toHaveBeenCalledWith('\x1b]11;#0d1b2a\x1b\\');

      writeSpy.mockRestore();
    });

    it('全プリセットが有効なカラーコードを持つ', () => {
      const presets = getAllPresets();
      for (const p of presets) {
        expect(p.bg).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
    });
  });

  describe('clear コマンド: テーマファイル削除とリセット', () => {
    it('テーマファイルを削除し、リセットシーケンスを発行する', () => {
      const writeSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);

      // テーマファイルを作成
      writeThemeFile(tmpDir, { bg: '#0d1b2a', fg: '#e0e1dd' });
      expect(existsSync(path.join(tmpDir, '.ghostty-theme'))).toBe(true);

      // 削除
      const removed = removeThemeFile(tmpDir);
      expect(removed).toBe(true);
      expect(existsSync(path.join(tmpDir, '.ghostty-theme'))).toBe(false);

      // リセットシーケンス
      resetAll();
      expect(writeSpy).toHaveBeenCalledWith('\x1b]111\x1b\\');
      expect(writeSpy).toHaveBeenCalledWith('\x1b]110\x1b\\');

      writeSpy.mockRestore();
    });
  });

  describe('gitignore 統合', () => {
    it('グローバル gitignore に .ghostty-theme を追加する', () => {
      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);

      const result = addToGlobalGitignore();
      expect(result.success).toBe(true);

      const ignorePath = path.join(tmpDir, '.config', 'git', 'ignore');
      const content = readFileSync(ignorePath, 'utf-8');
      expect(content).toContain('.ghostty-theme');

      // 2回目: 重複しない
      addToGlobalGitignore();
      const content2 = readFileSync(ignorePath, 'utf-8');
      const matches = content2.match(/\.ghostty-theme/g);
      expect(matches!.length).toBe(1);

      homedirSpy.mockRestore();
    });
  });
});
