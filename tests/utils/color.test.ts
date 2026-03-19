import { describe, it, expect } from 'vitest';
import { isValidHex, validateHexColor } from '../../src/utils/color.js';

describe('utils/color', () => {
  describe('isValidHex', () => {
    it('正しい #RRGGBB 形式を有効と判定する', () => {
      expect(isValidHex('#0d1b2a')).toBe(true);
      expect(isValidHex('#FFFFFF')).toBe(true);
      expect(isValidHex('#000000')).toBe(true);
      expect(isValidHex('#aAbBcC')).toBe(true);
    });

    it('# なしのカラーコードを無効と判定する', () => {
      expect(isValidHex('0d1b2a')).toBe(false);
    });

    it('3桁のショートハンドを無効と判定する', () => {
      expect(isValidHex('#fff')).toBe(false);
    });

    it('不正な文字を含むコードを無効と判定する', () => {
      expect(isValidHex('#GGGGGG')).toBe(false);
      expect(isValidHex('#0d1b2g')).toBe(false);
    });

    it('色名文字列を無効と判定する', () => {
      expect(isValidHex('red')).toBe(false);
      expect(isValidHex('blue')).toBe(false);
    });

    it('空文字列を無効と判定する', () => {
      expect(isValidHex('')).toBe(false);
    });

    it('7桁以上のコードを無効と判定する', () => {
      expect(isValidHex('#0d1b2a0')).toBe(false);
    });
  });

  describe('validateHexColor', () => {
    it('正しい形式では undefined を返す', () => {
      expect(validateHexColor('#0d1b2a')).toBeUndefined();
    });

    it('不正な形式では日本語エラーメッセージを返す', () => {
      const result = validateHexColor('red');
      expect(result).toBeTypeOf('string');
      expect(result!.length).toBeGreaterThan(0);
    });

    it('空文字列でもエラーメッセージを返す', () => {
      const result = validateHexColor('');
      expect(result).toBeTypeOf('string');
    });
  });
});
