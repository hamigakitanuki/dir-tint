import { intro, outro, select, text, isCancel, cancel } from '@clack/prompts';
import { setBgColor, resetAll } from '../utils/osc.js';
import { validateHexColor, isValidHex } from '../utils/color.js';
import { writeThemeFile, resolveThemePath } from '../core/theme.js';
import { toSelectOptions } from '../core/presets.js';

export async function handleSetCommand(color?: string): Promise<void> {
  intro('🎨 dir-tint: Workspace Color Setup');

  let finalColor: string;

  if (color) {
    const error = validateHexColor(color);
    if (error) {
      cancel(error);
      process.exit(1);
    }
    finalColor = color;
  } else {
    const options = [
      ...toSelectOptions(),
      { value: 'custom', label: 'カスタムカラーを入力...', hint: '#RRGGBB 形式' },
    ];

    const selected = await select({
      message: 'このディレクトリのテーマカラーを選択してください',
      options,
    });

    if (isCancel(selected)) {
      cancel('操作をキャンセルしました。');
      resetAll();
      process.exit(0);
    }

    if (selected === 'custom') {
      const customInput = await text({
        message: 'カスタムカラーをHEX形式で入力してください',
        placeholder: '#1e1e1e',
        validate: validateHexColor,
      });

      if (isCancel(customInput)) {
        cancel('操作をキャンセルしました。');
        resetAll();
        process.exit(0);
      }
      finalColor = customInput as string;
    } else {
      finalColor = selected as string;
    }
  }

  const targetDir = resolveThemePath(process.cwd());
  writeThemeFile(targetDir, { bg: finalColor });
  setBgColor(finalColor);

  outro(`✨ .ghostty-theme を作成し、背景色を ${finalColor} に変更しました！`);
}
