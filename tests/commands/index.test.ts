import { describe, it, expect } from 'vitest';
import { execSync } from 'child_process';
import path from 'path';

const CLI = path.resolve('src/index.ts');
const run = (args: string) =>
  execSync(`npx tsx ${CLI} ${args} 2>&1`, { encoding: 'utf-8', timeout: 10000 });

describe('CLI エントリポイント', () => {
  it('--help でコマンド一覧を表示する', () => {
    const output = run('--help');
    expect(output).toContain('dir-tint');
    expect(output).toContain('init');
    expect(output).toContain('set');
    expect(output).toContain('preset');
    expect(output).toContain('clear');
  });

  it('--version でバージョンを表示する', () => {
    const output = run('--version');
    expect(output).toContain('0.1.0');
  });
});
