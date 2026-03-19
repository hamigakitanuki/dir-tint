function isTmux(): boolean {
  return !!process.env.TMUX;
}

function emit(sequence: string): void {
  if (isTmux()) {
    // DCS passthrough: ESC文字を二重化してラップ
    const escaped = sequence.replaceAll('\x1b', '\x1b\x1b');
    process.stdout.write(`\x1bPtmux;${escaped}\x1b\\`);
  } else {
    process.stdout.write(sequence);
  }
}

export function setBgColor(hex: string): void {
  emit(`\x1b]11;${hex}\x1b\\`);
}

export function setFgColor(hex: string): void {
  emit(`\x1b]10;${hex}\x1b\\`);
}

export function setTitle(title: string): void {
  emit(`\x1b]0;${title}\x07`);
}

export function resetBgColor(): void {
  emit('\x1b]111\x1b\\');
}

export function resetFgColor(): void {
  emit('\x1b]110\x1b\\');
}

export function resetAll(): void {
  resetBgColor();
  resetFgColor();
}
