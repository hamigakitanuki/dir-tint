import { cac } from 'cac';
import { handleSetCommand } from './commands/set.js';
import { handlePresetCommand } from './commands/preset.js';
import { handleClearCommand } from './commands/clear.js';
import { handleInitCommand } from './commands/init.js';

const cli = cac('dir-tint');

cli
  .command('init', 'シェルのフック(.zshrc等)を自動設定します')
  .action(async () => {
    await handleInitCommand();
  });

cli
  .command('set [color]', '対話的にディレクトリの背景色を設定します')
  .action(async (color?: string) => {
    await handleSetCommand(color);
  });

cli
  .command('preset [name]', 'プリセットテーマを適用します')
  .action(async (name?: string) => {
    await handlePresetCommand(name);
  });

cli
  .command('clear', '現在のディレクトリの背景色設定を解除します')
  .action(async () => {
    await handleClearCommand();
  });

cli.help();
cli.version('0.1.0');
cli.parse();
