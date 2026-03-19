import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { handleSetCommand } from '../../src/commands/set.js';
import * as osc from '../../src/utils/osc.js';
import * as theme from '../../src/core/theme.js';

// @clack/prompts をモック
vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  cancel: vi.fn(),
  select: vi.fn(),
  text: vi.fn(),
  isCancel: vi.fn(() => false),
}));

describe('commands/set', () => {
  let setBgSpy: ReturnType<typeof vi.spyOn>;
  let writeSpy: ReturnType<typeof vi.spyOn>;
  let resolveSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    setBgSpy = vi.spyOn(osc, 'setBgColor').mockImplementation(() => {});
    vi.spyOn(osc, 'resetAll').mockImplementation(() => {});
    writeSpy = vi.spyOn(theme, 'writeThemeFile').mockImplementation(() => {});
    resolveSpy = vi.spyOn(theme, 'resolveThemePath').mockReturnValue('/tmp/test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('引数にHEXカラーを指定すると直接適用する', async () => {
    await handleSetCommand('#0d1b2a');

    expect(writeSpy).toHaveBeenCalledWith('/tmp/test', { bg: '#0d1b2a' });
    expect(setBgSpy).toHaveBeenCalledWith('#0d1b2a');
  });

  it('無効なHEXカラー引数ではエラーで終了する', async () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('exit');
    });

    await expect(handleSetCommand('invalid')).rejects.toThrow('exit');
    expect(writeSpy).not.toHaveBeenCalled();

    exitSpy.mockRestore();
  });

  it('対話モードでプリセット選択するとテーマファイルを生成する', async () => {
    const clack = await import('@clack/prompts');
    vi.mocked(clack.select).mockResolvedValue('#0d1b2a');

    await handleSetCommand();

    expect(writeSpy).toHaveBeenCalledWith('/tmp/test', { bg: '#0d1b2a' });
    expect(setBgSpy).toHaveBeenCalledWith('#0d1b2a');
  });

  it('カスタムカラー入力を選択するとtextプロンプトを表示する', async () => {
    const clack = await import('@clack/prompts');
    vi.mocked(clack.select).mockResolvedValue('custom');
    vi.mocked(clack.text).mockResolvedValue('#aabbcc');

    await handleSetCommand();

    expect(clack.text).toHaveBeenCalled();
    expect(writeSpy).toHaveBeenCalledWith('/tmp/test', { bg: '#aabbcc' });
  });
});
