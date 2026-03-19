import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { handleClearCommand } from '../../src/commands/clear.js';
import * as osc from '../../src/utils/osc.js';
import * as theme from '../../src/core/theme.js';

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  cancel: vi.fn(),
}));

describe('commands/clear', () => {
  let resetSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetSpy = vi.spyOn(osc, 'resetAll').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('テーマファイルが存在する場合、削除してリセットする', async () => {
    vi.spyOn(theme, 'removeThemeFile').mockReturnValue(true);

    await handleClearCommand();

    expect(resetSpy).toHaveBeenCalled();
  });

  it('テーマファイルが存在しない場合、リセットしない', async () => {
    vi.spyOn(theme, 'removeThemeFile').mockReturnValue(false);
    const clack = await import('@clack/prompts');

    await handleClearCommand();

    expect(resetSpy).not.toHaveBeenCalled();
    expect(clack.cancel).toHaveBeenCalled();
  });
});
