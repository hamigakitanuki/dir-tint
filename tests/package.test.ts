import { describe, it, expect } from 'vitest';
import { execSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import path from 'path';

describe('パッケージ配布設定', () => {
  it('package.json に正しい bin フィールドが設定されている', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));
    expect(pkg.bin).toEqual({ 'dir-tint': './dist/index.js' });
  });

  it('package.json に files フィールドで dist/ が指定されている', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));
    expect(pkg.files).toContain('dist');
  });

  it('package.json に build スクリプトが定義されている', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));
    expect(pkg.scripts.build).toBeDefined();
  });

  it('package.json に dev スクリプトが定義されている', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));
    expect(pkg.scripts.dev).toBeDefined();
  });

  it('ビルド出力に shebang が含まれる', () => {
    execSync('npx tsup', { stdio: 'ignore', timeout: 15000 });
    expect(existsSync('dist/index.js')).toBe(true);
    const content = readFileSync('dist/index.js', 'utf-8');
    expect(content.startsWith('#!/usr/bin/env node')).toBe(true);
  });

  it('ビルド後に --help が正常動作する', () => {
    const output = execSync('node dist/index.js --help 2>&1', {
      encoding: 'utf-8',
      timeout: 10000,
    });
    expect(output).toContain('init');
    expect(output).toContain('set');
    expect(output).toContain('preset');
    expect(output).toContain('clear');
  });

  it('ESM type が設定されている', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));
    expect(pkg.type).toBe('module');
  });
});
