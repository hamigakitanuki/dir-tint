import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  detectShell,
  getHookScript,
  getRcPath,
  isHookInstalled,
  installHook,
  addToGlobalGitignore,
} from '../../src/core/shell.js';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { mkdtempSync, realpathSync } from 'fs';
import { tmpdir } from 'os';

describe('core/shell', () => {
  const originalShell = process.env.SHELL;

  afterEach(() => {
    if (originalShell !== undefined) {
      process.env.SHELL = originalShell;
    } else {
      delete process.env.SHELL;
    }
  });

  describe('detectShell', () => {
    it('zsh を検出する', () => {
      process.env.SHELL = '/bin/zsh';
      expect(detectShell()).toBe('zsh');
    });

    it('fish を検出する', () => {
      process.env.SHELL = '/usr/bin/fish';
      expect(detectShell()).toBe('fish');
    });

    it('bash を検出する', () => {
      process.env.SHELL = '/bin/bash';
      expect(detectShell()).toBe('bash');
    });

    it('未対応シェルでは null を返す', () => {
      process.env.SHELL = '/bin/tcsh';
      expect(detectShell()).toBeNull();
    });

    it('$SHELL 未設定では null を返す', () => {
      delete process.env.SHELL;
      expect(detectShell()).toBeNull();
    });
  });

  describe('getHookScript', () => {
    it('zsh 用スクリプトに chpwd_functions が含まれる', () => {
      const script = getHookScript('zsh');
      expect(script).toContain('chpwd_functions');
      expect(script).toContain('# ── dir-tint');
      expect(script).toContain('git rev-parse --show-toplevel');
      expect(script).toContain('.ghostty-theme');
    });

    it('fish 用スクリプトに --on-variable PWD が含まれる', () => {
      const script = getHookScript('fish');
      expect(script).toContain('--on-variable PWD');
      expect(script).toContain('# ── dir-tint');
      expect(script).toContain('.ghostty-theme');
    });

    it('bash 用スクリプトに PROMPT_COMMAND が含まれる', () => {
      const script = getHookScript('bash');
      expect(script).toContain('PROMPT_COMMAND');
      expect(script).toContain('# ── dir-tint');
      expect(script).toContain('.ghostty-theme');
    });

    it('全シェルスクリプトに tmux DCS passthrough 対応が含まれる', () => {
      for (const shell of ['zsh', 'fish', 'bash'] as const) {
        const script = getHookScript(shell);
        expect(script).toContain('TMUX');
        expect(script).toContain('Ptmux');
      }
    });

    it('全シェルスクリプトにデフォルト復帰ロジックが含まれる', () => {
      for (const shell of ['zsh', 'fish', 'bash'] as const) {
        const script = getHookScript(shell);
        // OSC 111 (reset bg) と OSC 110 (reset fg)
        expect(script).toContain('111');
        expect(script).toContain('110');
      }
    });

    it('全シェルスクリプトにシェル起動時の適用呼び出しが含まれる', () => {
      const zsh = getHookScript('zsh');
      expect(zsh).toContain('_dir_tint_apply');
      // 最後の行付近で直接呼び出しがある
      const lines = zsh.trim().split('\n');
      const lastLines = lines.slice(-3).join('\n');
      expect(lastLines).toContain('_dir_tint_apply');
    });
  });

  describe('getRcPath', () => {
    it('zsh では ~/.zshrc を返す', () => {
      expect(getRcPath('zsh')).toBe(path.join(os.homedir(), '.zshrc'));
    });

    it('fish では ~/.config/fish/conf.d/dir-tint.fish を返す', () => {
      expect(getRcPath('fish')).toBe(
        path.join(os.homedir(), '.config', 'fish', 'conf.d', 'dir-tint.fish'),
      );
    });

    it('bash では ~/.bashrc を返す', () => {
      expect(getRcPath('bash')).toBe(path.join(os.homedir(), '.bashrc'));
    });
  });

  describe('isHookInstalled', () => {
    it('マーカーコメントが存在する場合 true を返す', () => {
      const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-shell-')));
      const rcPath = path.join(tmpDir, '.zshrc');
      fs.writeFileSync(rcPath, 'existing content\n# ── dir-tint\nsome hook\n');

      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);
      expect(isHookInstalled('zsh')).toBe(true);
      homedirSpy.mockRestore();
    });

    it('マーカーコメントが存在しない場合 false を返す', () => {
      const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-shell-')));
      const rcPath = path.join(tmpDir, '.zshrc');
      fs.writeFileSync(rcPath, 'existing content\n');

      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);
      expect(isHookInstalled('zsh')).toBe(false);
      homedirSpy.mockRestore();
    });

    it('RCファイルが存在しない場合 false を返す', () => {
      const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-shell-')));
      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);
      expect(isHookInstalled('zsh')).toBe(false);
      homedirSpy.mockRestore();
    });
  });

  describe('installHook', () => {
    it('RCファイルにフックを追記する', () => {
      const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-shell-')));
      const rcPath = path.join(tmpDir, '.zshrc');
      fs.writeFileSync(rcPath, 'existing content\n');

      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);
      const result = installHook('zsh');
      expect(result.success).toBe(true);

      const content = fs.readFileSync(rcPath, 'utf-8');
      expect(content).toContain('existing content');
      expect(content).toContain('# ── dir-tint');
      homedirSpy.mockRestore();
    });

    it('既にインストール済みの場合はスキップする', () => {
      const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-shell-')));
      const rcPath = path.join(tmpDir, '.zshrc');
      fs.writeFileSync(rcPath, '# ── dir-tint\nhook content\n');

      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);
      const result = installHook('zsh');
      expect(result.success).toBe(true);

      // 内容が重複していないことを確認
      const content = fs.readFileSync(rcPath, 'utf-8');
      const matches = content.match(/# ── dir-tint/g);
      expect(matches!.length).toBe(1);
      homedirSpy.mockRestore();
    });

    it('fish の場合 conf.d ディレクトリを作成する', () => {
      const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-shell-')));

      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);
      const result = installHook('fish');
      expect(result.success).toBe(true);

      const fishPath = path.join(tmpDir, '.config', 'fish', 'conf.d', 'dir-tint.fish');
      expect(fs.existsSync(fishPath)).toBe(true);
      homedirSpy.mockRestore();
    });
  });

  describe('addToGlobalGitignore', () => {
    it('.ghostty-theme をグローバル gitignore に追加する', () => {
      const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-git-')));

      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);
      const result = addToGlobalGitignore();
      expect(result.success).toBe(true);

      const ignorePath = path.join(tmpDir, '.config', 'git', 'ignore');
      const content = fs.readFileSync(ignorePath, 'utf-8');
      expect(content).toContain('.ghostty-theme');
      homedirSpy.mockRestore();
    });

    it('既に含まれている場合はスキップする', () => {
      const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-git-')));
      const gitDir = path.join(tmpDir, '.config', 'git');
      fs.mkdirSync(gitDir, { recursive: true });
      fs.writeFileSync(path.join(gitDir, 'ignore'), '.ghostty-theme\n');

      const homedirSpy = vi.spyOn(os, 'homedir').mockReturnValue(tmpDir);
      const result = addToGlobalGitignore();
      expect(result.success).toBe(true);

      const content = fs.readFileSync(path.join(gitDir, 'ignore'), 'utf-8');
      const matches = content.match(/\.ghostty-theme/g);
      expect(matches!.length).toBe(1);
      homedirSpy.mockRestore();
    });
  });
});
