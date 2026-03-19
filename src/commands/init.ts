import { intro, outro, confirm, cancel, log, spinner } from '@clack/prompts';
import {
  detectShell,
  isHookInstalled,
  installHook,
  addToGlobalGitignore,
  getRcPath,
} from '../core/shell.js';

export async function handleInitCommand(): Promise<void> {
  intro('🚀 dir-tint: Shell Hook Initialization');

  const shell = detectShell();

  if (!shell) {
    cancel(
      `サポート対象外のシェルです。対応シェル: zsh, fish, bash\n` +
        `手動セットアップについては README を参照してください。`,
    );
    process.exit(1);
  }

  log.info(`検出されたシェル: ${shell}`);

  if (isHookInstalled(shell)) {
    log.success('dir-tint のシェルフックは設定済みです。');
  } else {
    const shouldInstall = await confirm({
      message: `${getRcPath(shell)} にディレクトリ移動を検知するフックを追記しますか？`,
    });

    if (!shouldInstall) {
      outro('セットアップをキャンセルしました。');
      process.exit(0);
    }

    const s = spinner();
    s.start('シェルフックをインストール中...');
    const result = installHook(shell);
    s.stop(`シェルフックを ${result.path} に追記しました。`);
  }

  const shouldAddGitignore = await confirm({
    message: 'グローバル .gitignore に .ghostty-theme を追加しますか？（チーム開発推奨）',
  });

  if (shouldAddGitignore) {
    const result = addToGlobalGitignore();
    log.success(`.ghostty-theme を ${result.path} に追加しました。`);
  }

  const rcPath = getRcPath(shell);
  const sourceCmd =
    shell === 'fish' ? 'ターミナルを再起動' : `source ${rcPath}`;
  outro(`🎉 セットアップ完了！${sourceCmd} を実行して反映させてください。`);
}
