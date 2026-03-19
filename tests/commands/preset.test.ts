import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { handlePresetCommand } from '../../src/commands/preset.js';
import * as osc from '../../src/utils/osc.js';
import * as theme from '../../src/core/theme.js';

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  cancel: vi.fn(),
  log: { info: vi.fn(), success: vi.fn() },
  select: vi.fn(),
  isCancel: vi.fn(() => false),
}));

describe('commands/preset', () => {
  let setBgSpy: ReturnType<typeof vi.spyOn>;
  let writeSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    setBgSpy = vi.spyOn(osc, 'setBgColor').mockImplementation(() => {});
    writeSpy = vi.spyOn(theme, 'writeThemeFile').mockImplementation(() => {});
    vi.spyOn(theme, 'resolveThemePath').mockReturnValue('/tmp/test');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('プリセット名を指定すると対応するカラーを適用する', async () => {
    await handlePresetCommand('infra');

    expect(writeSpy).toHaveBeenCalledWith('/tmp/test', { bg: '#0d1b2a' });
    expect(setBgSpy).toHaveBeenCalledWith('#0d1b2a');
  });

  it('存在しないプリセット名ではエラーで終了する', async () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('exit');
    });

    await expect(handlePresetCommand('nonexistent')).rejects.toThrow('exit');
    expect(writeSpy).not.toHaveBeenCalled();

    exitSpy.mockRestore();
  });

  it('引数なしで対話的にプリセットを選択する', async () => {
    const clack = await import('@clack/prompts');
    vi.mocked(clack.select).mockResolvedValue('#1a0b2e');

    await handlePresetCommand();

    expect(clack.select).toHaveBeenCalled();
    expect(writeSpy).toHaveBeenCalledWith('/tmp/test', { bg: '#1a0b2e' });
  });
});
