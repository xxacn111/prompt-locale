import { SCRIPT_ORDER, scriptOfCodePoint } from './scripts.ts';
import type { ScriptName } from './scripts.ts';

export type ScriptShare = {
  script: ScriptName;
  count: number;
  share: number;
};

export type LineReport = {
  line: number;
  text: string;
  letters: number;
  shares: ScriptShare[];
  dominant: ScriptName | null;
  mixed: boolean;
};

export type FileReport = {
  file: string;
  lines: number;
  letters: number;
  scripts: ScriptName[];
  mixedLines: LineReport[];
};

export const DEFAULT_MIN_RATIO = 0.2;

export function countScripts(text: string): Map<ScriptName, number> {
  const counts = new Map<ScriptName, number>();
  for (const char of text) {
    const cp = char.codePointAt(0);
    if (cp === undefined) continue;
    const script = scriptOfCodePoint(cp);
    if (script === null) continue;
    counts.set(script, (counts.get(script) ?? 0) + 1);
  }
  return counts;
}

export function analyzeLine(
  text: string,
  line: number,
  minRatio: number = DEFAULT_MIN_RATIO,
): LineReport {
  const counts = countScripts(text);
  let letters = 0;
  for (const count of counts.values()) {
    letters += count;
  }
  const shares: ScriptShare[] = [];
  for (const script of SCRIPT_ORDER) {
    const count = counts.get(script);
    if (count === undefined) continue;
    shares.push({ script, count, share: letters === 0 ? 0 : count / letters });
  }
  shares.sort(
    (a, b) =>
      b.count - a.count || SCRIPT_ORDER.indexOf(a.script) - SCRIPT_ORDER.indexOf(b.script),
  );
  const dominant = shares.length > 0 ? shares[0].script : null;
  const minority = shares.slice(1);
  const mixed = shares.length > 1 && minority.some((entry) => entry.share >= minRatio);
  return { line, text, letters, shares, dominant, mixed };
}

export function analyzeFile(
  file: string,
  content: string,
  minRatio: number = DEFAULT_MIN_RATIO,
): FileReport {
  const raw = content.split(/\r?\n/);
  const seen = new Set<ScriptName>();
  const mixedLines: LineReport[] = [];
  let letters = 0;
  raw.forEach((text, index) => {
    const report = analyzeLine(text, index + 1, minRatio);
    letters += report.letters;
    for (const share of report.shares) {
      seen.add(share.script);
    }
    if (report.mixed) mixedLines.push(report);
  });
  return {
    file,
    lines: raw.length,
    letters,
    scripts: SCRIPT_ORDER.filter((script) => seen.has(script)),
    mixedLines,
  };
}

export function formatShares(report: LineReport): string {
  return report.shares.map((share) => `${share.script}:${share.count}`).join(',');
}
