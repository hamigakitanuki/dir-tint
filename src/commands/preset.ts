import { intro, outro, select, isCancel, cancel, log } from '@clack/prompts';
import { setBgColor } from '../utils/osc.js';
import { writeThemeFile, resolveThemePath } from '../core/theme.js';
import { findPreset, getAllPresets, toSelectOptions } from '../core/presets.js';

export async function handlePresetCommand(name?: string): Promise<void> {
  intro('🎨 dir-tint: Preset Theme');

  let bg: string;

  if (name) {
    const preset = findPreset(name);
    if (!preset) {
      const available = getAllPresets().map((p) => p.name).join(', ');
      cancel(`プリセット "${name}" が見つかりません。利用可能: ${available}`);
      process.exit(1);
    }
    bg = preset.bg;
    log.info(`プリセット "${preset.label}" を適用します`);
  } else {
    const selected = await select({
      message: '適用するプリセットを選択してください',
      options: toSelectOptions(),
    });

    if (isCancel(selected)) {
      cancel('操作をキャンセルしました。');
      process.exit(0);
    }

    bg = selected as string;
  }

  const targetDir = resolveThemePath(process.cwd());
  writeThemeFile(targetDir, { bg });
  setBgColor(bg);

  outro(`✨ プリセットテーマを適用しました (${bg})`);
}
