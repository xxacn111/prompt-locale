import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeFile, analyzeLine, countScripts, DEFAULT_MIN_RATIO } from '../src/detect.ts';
import { scriptOfCodePoint } from '../src/scripts.ts';

test('latin only lines stay clean', () => {
  const report = analyzeLine('deploy the nightly cron job', 1);
  assert.equal(report.mixed, false);
  assert.equal(report.dominant, 'latin');
  assert.deepEqual(
    report.shares.map((share) => share.script),
    ['latin'],
  );
});

test('digits and punctuation are ignored', () => {
  const counts = countScripts('2024-06-01 03:15:00 --- 42');
  assert.equal(counts.size, 0);
});

test('cyrillic minority above the ratio is mixed', () => {
  const report = analyzeLine('refund policy check Возврат средств', 4, 0.2);
  assert.equal(report.mixed, true);
  assert.equal(report.dominant, 'latin');
  assert.ok(report.shares[1].share >= 0.2);
});

test('high ratio threshold keeps minorities quiet', () => {
  const report = analyzeLine('refund policy check Возврат средств', 4, 0.9);
  assert.equal(report.mixed, false);
});

test('han and kana count as separate scripts', () => {
  const report = analyzeLine('返金 ポリシー', 2);
  assert.deepEqual(
    report.shares.map((share) => share.script).sort(),
    ['han', 'kana'],
  );
  assert.equal(report.mixed, true);
});

test('file report collects mixed lines and scripts', () => {
  const content = ['deploy notes', 'Возврат средств refund', 'plain latin line'].join('\n');
  const report = analyzeFile('prompts/support.md', content);
  assert.equal(report.lines, 3);
  assert.equal(report.mixedLines.length, 1);
  assert.deepEqual(report.scripts.sort(), ['cyrillic', 'latin']);
  assert.equal(report.mixedLines[0].line, 2);
});

test('script lookup skips unmapped code points', () => {
  assert.equal(scriptOfCodePoint(0x0031), null);
  assert.equal(scriptOfCodePoint(0x4e2d), 'han');
  assert.equal(scriptOfCodePoint(0x0416), 'cyrillic');
});

test('default ratio applies when none is passed', () => {
  const report = analyzeLine('refund Возврат', 1);
  assert.equal(report.mixed, report.shares[1].share >= DEFAULT_MIN_RATIO);
});
