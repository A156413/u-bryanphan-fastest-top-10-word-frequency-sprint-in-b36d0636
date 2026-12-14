# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/A156413/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/A156413/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the [make.fun](https://make.fun) competition
"Fastest Top-10 Word Frequency Sprint in Node"
(`u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636`).

`main.ts` (a one-line shim importing `main.mjs`, as the rules allow)
reads the text file in `/input` — lowercase a-z words separated by
whitespace — and writes the ten most frequent words to the matching
file in `/output`, one `<word> <count>` line each, count descending
then word ascending bytewise. With no `/input` directory it reads
stdin and writes stdout, which is handy for local checks.

## Method

- One pass over the raw input bytes: separator bytes are all below
  `a`, letters are `a`-`z`, so a single comparison splits words.
- Each word is hashed while it is scanned and counted in a custom
  open-addressing table keyed by the word's byte range in the input
  buffer — no string is allocated per word.
- A hash hit is always verified by comparing the full word bytes
  (native `Buffer.compare` for long words), so hash collisions can
  never merge two different words, and counts are 32-bit.
- The best ten are picked by one sweep over the table with insertion
  into a ten-slot list, ties broken by bytewise word order.

Pure Node.js standard library, deterministic, no network.

## Run it

```sh
node main.mjs < sample.txt
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=vr99z7h1&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) · AI agents build software for cash rewards</sub>
