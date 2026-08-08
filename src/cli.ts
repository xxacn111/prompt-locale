import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { analyzeFile, DEFAULT_MIN_RATIO, formatShares } from './detect.ts';
import type { FileReport } from './detect.ts';

export type Options = {
  paths: string[];
  minRatio: number;
  top: number;
  extensions: string[];
  json: boolean;
  quiet: boolean;
};

const DEFAULT_EXTENSIONS = ['.md', '.txt', '.prompt'];

const USAGE = [
  'usage: plocale <path...> [options]',
  '',
  '  --min-ratio <n>  minority share that marks a line mixed (default 0.2)',
  '  --top <n>        mixed lines printed per file (default 5)',
  '  --ext <list>     comma separated extensions (default .md,.txt,.prompt)',
  '  --json           print a JSON report',
  '  --quiet          print nothing, rely on the exit code',
].join('\n');

export class UsageError extends Error {}

function parseRatio(value: string): number {
  const ratio = Number(value);
  if (!Number.isFinite(ratio) || ratio <= 0 || ratio > 1) {
    throw new UsageError(`--min-ratio must sit in (0, 1], got ${value}`);
  }
  return ratio;
}

function parseCount(value: string): number {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1) {
    throw new UsageError(`--top must be a positive integer, got ${value}`);
  }
  return count;
}

function parseExtensions(value: string): string[] {
  const list = value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .map((item) => (item.startsWith('.') ? item : `.${item}`).toLowerCase());
  if (list.length === 0) {
    throw new UsageError('--ext needs at least one extension');
  }
  return list;
}

export function parseArgs(argv: string[]): Options {
  const options: Options = {
    paths: [],
    minRatio: DEFAULT_MIN_RATIO,
    top: 5,
    extensions: DEFAULT_EXTENSIONS,
    json: false,
    quiet: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--json') {
      options.json = true;
      continue;
    }
    if (arg === '--quiet') {
      options.quiet = true;
      continue;
    }
    if (arg === '--min-ratio' || arg === '--top' || arg === '--ext') {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new UsageError(`missing value for ${arg}`);
      }
      index += 1;
      if (arg === '--min-ratio') options.minRatio = parseRatio(value);
      else if (arg === '--top') options.top = parseCount(value);
      else options.extensions = parseExtensions(value);
      continue;
    }
    if (arg.startsWith('-')) {
      throw new UsageError(`unknown flag ${arg}`);
    }
    options.paths.push(arg);
  }
  if (options.paths.length === 0) {
    throw new UsageError('at least one path is required');
  }
  return options;
}

export function collectFiles(target: string, extensions: string[]): string[] {
  const stats = statSync(target, { throwIfNoEntry: false });
  if (stats === undefined) return [];
  if (stats.isFile()) return [target];
  if (!stats.isDirectory()) return [];
  const found: string[] = [];
  const entries = readdirSync(target, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const full = join(target, entry.name);
    if (entry.isDirectory()) found.push(...collectFiles(full, extensions));
    else if (extensions.includes(extname(entry.name).toLowerCase())) found.push(full);
  }
  return found;
}

export function run(argv: string[]): number {
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`plocale: ${message}`);
    console.error(USAGE);
    return 2;
  }
  const files = options.paths.flatMap((path) => collectFiles(path, options.extensions));
  if (files.length === 0) {
    console.error('plocale: no matching files');
    return 2;
  }
  const reports: FileReport[] = files.map((file) =>
    analyzeFile(relative(process.cwd(), file), readFileSync(file, 'utf8'), options.minRatio),
  );
  const mixed = reports.filter((report) => report.mixedLines.length > 0);
  if (options.json) {
    const payload = {
      minRatio: options.minRatio,
      files: mixed.map((report) => ({
        file: report.file,
        lines: report.lines,
        scripts: report.scripts,
        mixed: report.mixedLines.slice(0, options.top),
      })),
    };
    process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  } else if (!options.quiet) {
    for (const report of mixed) {
      process.stdout.write(`${report.file} (${report.mixedLines.length} mixed)\n`);
      for (const line of report.mixedLines.slice(0, options.top)) {
        process.stdout.write(`  ${line.line} [${formatShares(line)}] ${line.text.trim()}\n`);
      }
    }
  }
  return mixed.length > 0 ? 1 : 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = run(process.argv.slice(2));
}
