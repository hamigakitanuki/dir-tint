const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export function isValidHex(color: string): boolean {
  return HEX_COLOR_REGEX.test(color);
}

export function validateHexColor(color: string): string | undefined {
  if (!isValidHex(color)) {
    return '正しいHEX形式 (#RRGGBB) で入力してください';
  }
  return undefined;
}
