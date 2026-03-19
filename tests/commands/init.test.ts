import { describe, it, expect, vi, afterEach } from 'vitest';
import { handleInitCommand } from '../../src/commands/init.js';
import * as shell from '../../src/core/shell.js';

vi.mock('@clack/prompts', () => ({
  intro: vi.fn(),
  outro: vi.fn(),
  cancel: vi.fn(),
  confirm: vi.fn(),
  log: { info: vi.fn(), success: vi.fn() },
  spinner: vi.fn(() => ({ start: vi.fn(), stop: vi.fn() })),
}));

describe('commands/init', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('未対応シェルではエラーで終了する', async () => {
    vi.spyOn(shell, 'detectShell').mockReturnValue(null);
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('exit');
    });

    await expect(handleInitCommand()).rejects.toThrow('exit');
    exitSpy.mockRestore();
  });

  it('zsh を検出してフックをインストールする', async () => {
    vi.spyOn(shell, 'detectShell').mockReturnValue('zsh');
    vi.spyOn(shell, 'isHookInstalled').mockReturnValue(false);
    vi.spyOn(shell, 'getRcPath').mockReturnValue('/tmp/.zshrc');
    const installSpy = vi
      .spyOn(shell, 'installHook')
      .mockReturnValue({ success: true, path: '/tmp/.zshrc' });
    vi.spyOn(shell, 'addToGlobalGitignore').mockReturnValue({
      success: true,
      path: '/tmp/.config/git/ignore',
    });

    const clack = await import('@clack/prompts');
    vi.mocked(clack.confirm)
      .mockResolvedValueOnce(true)   // フック追記を承認
      .mockResolvedValueOnce(true);  // gitignore追加を承認

    await handleInitCommand();

    expect(installSpy).toHaveBeenCalledWith('zsh');
  });

  it('フックが設定済みの場合はスキップする', async () => {
    vi.spyOn(shell, 'detectShell').mockReturnValue('zsh');
    vi.spyOn(shell, 'isHookInstalled').mockReturnValue(true);
    vi.spyOn(shell, 'getRcPath').mockReturnValue('/tmp/.zshrc');
    const installSpy = vi.spyOn(shell, 'installHook');
    vi.spyOn(shell, 'addToGlobalGitignore').mockReturnValue({
      success: true,
      path: '/tmp/.config/git/ignore',
    });

    const clack = await import('@clack/prompts');
    vi.mocked(clack.confirm).mockResolvedValueOnce(false); // gitignore追加を拒否

    await handleInitCommand();

    expect(installSpy).not.toHaveBeenCalled();
    const logMod = await import('@clack/prompts');
    expect(logMod.log.success).toHaveBeenCalled();
  });
});
