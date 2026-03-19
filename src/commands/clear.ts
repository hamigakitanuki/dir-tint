import { intro, outro, cancel } from '@clack/prompts';
import { resetAll } from '../utils/osc.js';
import { removeThemeFile } from '../core/theme.js';

export async function handleClearCommand(): Promise<void> {
  intro('🧹 dir-tint: Clear Workspace Color');

  const removed = removeThemeFile(process.cwd());

  if (removed) {
    resetAll();
    outro('✨ .ghostty-theme を削除し、デフォルトの背景色に戻しました。');
  } else {
    cancel('このディレクトリには .ghostty-theme が存在しません。');
  }
}
