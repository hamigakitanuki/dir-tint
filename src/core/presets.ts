import fs from 'fs';
import path from 'path';
import os from 'os';
import { isValidHex } from '../utils/color.js';

export interface Preset {
  name: string;
  label: string;
  hint: string;
  bg: string;
  fg?: string;
}

const DEFAULT_PRESETS: Preset[] = [
  { name: 'infra', label: 'インフラ/クラウド - Deep Navy', hint: '信頼感のある深い紺', bg: '#0d1b2a' },
  { name: 'ai', label: 'AI/教育 - Deep Green', hint: '知的な深い緑', bg: '#0b1a0b' },
  { name: 'frontend', label: 'フロントエンド/クリエイティブ - Deep Purple', hint: '創造的な深い紫', bg: '#1a0b2e' },
  { name: 'content', label: 'コンテンツ/執筆 - Warm Red', hint: '暖かみのある赤', bg: '#1f0c0c' },
  { name: 'data', label: 'データ/分析 - Deep Teal', hint: '分析的な深いティール', bg: '#0b1a1a' },
];

function loadCustomPresets(): Preset[] {
  const presetsPath = path.join(os.homedir(), '.config', 'dir-tint', 'presets.json');

  if (!fs.existsSync(presetsPath)) return [];

  try {
    const raw = fs.readFileSync(presetsPath, 'utf-8');
    const parsed: unknown[] = JSON.parse(raw);

    return parsed.filter((p): p is Preset => {
      const item = p as Record<string, unknown>;
      if (typeof item.name !== 'string' || typeof item.bg !== 'string') return false;
      if (!isValidHex(item.bg)) {
        console.warn(`dir-tint: カスタムプリセット "${item.name}" のカラーコード "${item.bg}" は無効です。スキップします。`);
        return false;
      }
      return true;
    });
  } catch {
    return [];
  }
}

export function getAllPresets(): Preset[] {
  return [...DEFAULT_PRESETS, ...loadCustomPresets()];
}

export function findPreset(name: string): Preset | undefined {
  return getAllPresets().find((p) => p.name === name);
}

export function toSelectOptions(): Array<{ value: string; label: string; hint: string }> {
  return getAllPresets().map((p) => ({
    value: p.bg,
    label: p.label,
    hint: p.hint,
  }));
}
