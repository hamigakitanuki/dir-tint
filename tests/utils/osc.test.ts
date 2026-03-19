import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  setBgColor,
  setFgColor,
  setTitle,
  resetBgColor,
  resetFgColor,
  resetAll,
} from '../../src/utils/osc.js';

describe('utils/osc', () => {
  let writeSpy: ReturnType<typeof vi.spyOn>;
  const originalTmux = process.env.TMUX;

  beforeEach(() => {
    writeSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    delete process.env.TMUX;
  });

  afterEach(() => {
    writeSpy.mockRestore();
    if (originalTmux !== undefined) {
      process.env.TMUX = originalTmux;
    } else {
      delete process.env.TMUX;
    }
  });

  describe('通常モード（tmux外）', () => {
    it('setBgColor が OSC 11 シーケンスを発行する', () => {
      setBgColor('#0d1b2a');
      expect(writeSpy).toHaveBeenCalledWith('\x1b]11;#0d1b2a\x1b\\');
    });

    it('setFgColor が OSC 10 シーケンスを発行する', () => {
      setFgColor('#e0e1dd');
      expect(writeSpy).toHaveBeenCalledWith('\x1b]10;#e0e1dd\x1b\\');
    });

    it('setTitle が OSC 0 シーケンスを発行する', () => {
      setTitle('my-project');
      expect(writeSpy).toHaveBeenCalledWith('\x1b]0;my-project\x07');
    });

    it('resetBgColor が OSC 111 シーケンスを発行する', () => {
      resetBgColor();
      expect(writeSpy).toHaveBeenCalledWith('\x1b]111\x1b\\');
    });

    it('resetFgColor が OSC 110 シーケンスを発行する', () => {
      resetFgColor();
      expect(writeSpy).toHaveBeenCalledWith('\x1b]110\x1b\\');
    });

    it('resetAll が背景色・前景色のリセットを発行する', () => {
      resetAll();
      expect(writeSpy).toHaveBeenCalledTimes(2);
      expect(writeSpy).toHaveBeenCalledWith('\x1b]111\x1b\\');
      expect(writeSpy).toHaveBeenCalledWith('\x1b]110\x1b\\');
    });
  });

  describe('tmuxモード（DCS passthrough）', () => {
    beforeEach(() => {
      process.env.TMUX = '/tmp/tmux-1000/default,12345,0';
    });

    it('setBgColor が DCS passthrough でラップされたシーケンスを発行する', () => {
      setBgColor('#0d1b2a');
      const output = writeSpy.mock.calls[0]![0] as string;
      // DCS: ESC P tmux; ... ESC \
      expect(output).toContain('\x1bPtmux;');
      expect(output.endsWith('\x1b\\')).toBe(true);
      // 内部の ESC が二重化されている
      expect(output).toContain('\x1b\x1b]11;#0d1b2a');
    });

    it('resetBgColor が DCS passthrough でラップされる', () => {
      resetBgColor();
      const output = writeSpy.mock.calls[0]![0] as string;
      expect(output).toContain('\x1bPtmux;');
      expect(output).toContain('\x1b\x1b]111');
    });

    it('setTitle が DCS passthrough でラップされる', () => {
      setTitle('test-title');
      const output = writeSpy.mock.calls[0]![0] as string;
      expect(output).toContain('\x1bPtmux;');
      expect(output).toContain('\x1b\x1b]0;test-title');
    });
  });
});
