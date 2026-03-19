import { describe, it, expect } from 'vitest';

describe('プロジェクト基盤', () => {
  it('vitest が正常に動作する', () => {
    expect(1 + 1).toBe(2);
  });

  it('ESM インポートが正常に動作する', async () => {
    const { cac } = await import('cac');
    expect(typeof cac).toBe('function');
  });

  it('@clack/prompts がインポートできる', async () => {
    const clack = await import('@clack/prompts');
    expect(typeof clack.select).toBe('function');
    expect(typeof clack.text).toBe('function');
    expect(typeof clack.confirm).toBe('function');
  });
});
