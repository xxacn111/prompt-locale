export type ScriptName =
  | 'latin'
  | 'cyrillic'
  | 'greek'
  | 'han'
  | 'kana'
  | 'hangul'
  | 'arabic'
  | 'hebrew'
  | 'thai'
  | 'devanagari';

export type Range = {
  readonly name: ScriptName;
  readonly from: number;
  readonly to: number;
};

export const SCRIPT_ORDER: readonly ScriptName[] = [
  'latin',
  'cyrillic',
  'greek',
  'han',
  'kana',
  'hangul',
  'arabic',
  'hebrew',
  'thai',
  'devanagari',
];

export const RANGES: readonly Range[] = [
  { name: 'latin', from: 0x0041, to: 0x024f },
  { name: 'latin', from: 0x1e00, to: 0x1eff },
  { name: 'greek', from: 0x0370, to: 0x03ff },
  { name: 'cyrillic', from: 0x0400, to: 0x052f },
  { name: 'hebrew', from: 0x0590, to: 0x05ff },
  { name: 'arabic', from: 0x0600, to: 0x06ff },
  { name: 'devanagari', from: 0x0900, to: 0x097f },
  { name: 'thai', from: 0x0e00, to: 0x0e7f },
  { name: 'kana', from: 0x3040, to: 0x30ff },
  { name: 'han', from: 0x3400, to: 0x4dbf },
  { name: 'han', from: 0x4e00, to: 0x9fff },
  { name: 'hangul', from: 0xac00, to: 0xd7a3 },
];

export function scriptOfCodePoint(cp: number): ScriptName | null {
  for (const range of RANGES) {
    if (cp >= range.from && cp <= range.to) {
      return range.name;
    }
  }
  return null;
}
