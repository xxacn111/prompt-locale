# prompt-locale

Prompt files drift into mixed scripts once a team writes in more than one language.
plocale counts letters per Unicode script on every line and prints the ones where a
minority script crosses the ratio you set. It runs fine from a nightly cron entry.

## Behaviour

- Splits input on newlines; digits, punctuation and whitespace are ignored
- Maps letters to ten buckets: latin, cyrillic, greek, han, kana, hangul, arabic, hebrew, thai, devanagari
- A line is mixed when a non-dominant script holds at least `--min-ratio` of its letters
- Directories are walked recursively; dot entries and `node_modules` are skipped
- Exit code 0 means clean, 1 means mixed lines found, 2 means a usage problem

## Usage

```sh
node --experimental-strip-types src/cli.ts prompts/ --min-ratio 0.2 --top 3
```

```
prompts/support.md (2 mixed)
  12 [latin:41,cyrillic:9] Возврат средств за подписку
  40 [latin:22,han:6] 退款政策 summary
```

JSON for downstream jobs:

```sh
node --experimental-strip-types src/cli.ts prompts/ --json > report.json
```

## Flags

| flag | default | meaning |
| --- | --- | --- |
| `--min-ratio` | `0.2` | minority share that marks a line mixed |
| `--top` | `5` | mixed lines printed per file |
| `--ext` | `.md,.txt,.prompt` | extensions kept while walking |
| `--json` | off | JSON report instead of text |
| `--quiet` | off | suppress output, keep the exit code |

## Caveats

- Ranges are coarse: accented latin and IPA share the latin bucket
- Han and kana are separate, so most Japanese lines look mixed
- Files are read as UTF-8 and never rewritten

## Tests

```sh
npm test
```
