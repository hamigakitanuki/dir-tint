import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getAllPresets, findPreset, toSelectOptions } from '../../src/core/presets.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

describe('core/presets', () => {
  describe('getAllPresets', () => {
    it('5カテゴリのデフォルトプリセットを返す', () => {
      const presets = getAllPresets();
      expect(presets.length).toBeGreaterThanOrEqual(5);
    });

    it('各プリセットに必須フィールドが含まれる', () => {
      const presets = getAllPresets();
      for (const p of presets) {
        expect(p.name).toBeTypeOf('string');
        expect(p.label).toBeTypeOf('string');
        expect(p.hint).toBeTypeOf('string');
        expect(p.bg).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
    });

    it('インフラ/クラウドプリセットが #0d1b2a である', () => {
      const presets = getAllPresets();
      const infra = presets.find((p) => p.name === 'infra');
      expect(infra).toBeDefined();
      expect(infra!.bg).toBe('#0d1b2a');
    });
  });

  describe('findPreset', () => {
    it('名前でプリセットを検索できる', () => {
      const result = findPreset('frontend');
      expect(result).toBeDefined();
      expect(result!.name).toBe('frontend');
    });

    it('存在しない名前では undefined を返す', () => {
      const result = findPreset('nonexistent');
      expect(result).toBeUndefined();
    });
  });

  describe('toSelectOptions', () => {
    it('@clack/prompts の select 用オプション配列を返す', () => {
      const options = toSelectOptions();
      expect(options.length).toBeGreaterThanOrEqual(5);
      for (const opt of options) {
        expect(opt).toHaveProperty('value');
        expect(opt).toHaveProperty('label');
        expect(opt).toHaveProperty('hint');
      }
    });
  });

  describe('カスタムプリセット読み込み', () => {
    const configDir = path.join(os.homedir(), '.config', 'dir-tint');
    const presetsPath = path.join(configDir, 'presets.json');

    it('カスタムプリセットファイルが存在する場合、デフォルトとマージする', () => {
      const existsSpy = vi.spyOn(fs, 'existsSync');
      const readSpy = vi.spyOn(fs, 'readFileSync');

      existsSpy.mockImplementation((p) => {
        if (String(p) === presetsPath) return true;
        return (fs.existsSync as any).wrappedMethod
          ? existsSpy.getMockImplementation()!(p)
          : false;
      });

      readSpy.mockImplementation((p, opts) => {
        if (String(p) === presetsPath) {
          return JSON.stringify([
            { name: 'custom', label: 'Custom', hint: 'test', bg: '#aabbcc' },
          ]);
        }
        return readSpy.getMockImplementation()!(p, opts) as string;
      });

      const presets = getAllPresets();
      const custom = presets.find((p) => p.name === 'custom');
      expect(custom).toBeDefined();
      expect(custom!.bg).toBe('#aabbcc');

      existsSpy.mockRestore();
      readSpy.mockRestore();
    });
  });
});
