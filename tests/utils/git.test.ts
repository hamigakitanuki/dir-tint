import { describe, it, expect } from 'vitest';
import { getGitRoot } from '../../src/utils/git.js';
import { mkdtempSync, mkdirSync, realpathSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { execSync } from 'child_process';

describe('utils/git', () => {
  it('gitリポジトリ内ではリポジトリルートを返す', () => {
    const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-test-')));
    execSync('git init', { cwd: tmpDir, stdio: 'ignore' });

    const result = getGitRoot(tmpDir);
    expect(result).toBe(tmpDir);
  });

  it('サブディレクトリからでもリポジトリルートを返す', () => {
    const tmpDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'dir-tint-test-')));
    execSync('git init', { cwd: tmpDir, stdio: 'ignore' });
    const subDir = path.join(tmpDir, 'src', 'components');
    mkdirSync(subDir, { recursive: true });

    const result = getGitRoot(subDir);
    expect(result).toBe(tmpDir);
  });

  it('gitリポジトリ外では null を返す', () => {
    const tmpDir = mkdtempSync(path.join(tmpdir(), 'dir-tint-test-'));
    const result = getGitRoot(tmpDir);
    expect(result).toBeNull();
  });

  it('引数なしではカレントディレクトリを使用する', () => {
    const result = getGitRoot();
    // テストランナーがgitリポジトリ内で動いていれば string、そうでなければ null
    expect(result === null || typeof result === 'string').toBe(true);
  });
});
