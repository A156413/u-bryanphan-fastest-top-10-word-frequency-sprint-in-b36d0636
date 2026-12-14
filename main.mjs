// Fastest Top-10 Word Frequency Sprint in Node.
//
// Reads the single /input/<id>.in file (MAKEFUN_INPUT_DIR overrides the
// directory for local grading), counts lowercase a-z words separated by
// whitespace, and writes the ten most frequent to /output/<id>.out as
// "<word> <count>" lines, count descending then word ascending bytewise.
// With no input directory it reads stdin and writes stdout instead.
// main.ts is a one-line shim importing this file, as the rules allow,
// so Node's type stripping only ever sees that one line.
//
// Method: one pass over the raw bytes. Each word is hashed while it is
// scanned and counted in a custom open-addressing table keyed by the
// word's byte range in the input buffer, so no string is allocated per
// word. A hash hit is always verified by comparing the full word bytes,
// so hash collisions can never merge two different words. The best ten
// are then picked by a single sweep over the table.

import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let buf;
let outPath = null;
let names = null;
try { names = readdirSync(inDir); } catch { /* no input dir: stdin mode */ }
if (names !== null) {
  let name = null;
  for (let i = 0; i < names.length; i++) {
    if (names[i].endsWith('.in')) { name = names[i]; break; }
  }
  if (name === null && names.length > 0) name = names[0];
  if (name !== null) {
    buf = readFileSync(inDir + '/' + name);
    const base = name.endsWith('.in') ? name.slice(0, -3) : name;
    outPath = outDir + '/' + base + '.out';
  }
}
if (buf === undefined) buf = readFileSync(0);

const n = buf.length;

// Open-addressing table. lens[slot] === 0 marks an empty slot (every
// word has length >= 1); starts/lens locate the word in buf.
let cap = 16384;
let mask = cap - 1;
let starts = new Int32Array(cap);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let hashes = new Int32Array(cap);
let distinct = 0;

function grow() {
  const oldStarts = starts, oldLens = lens, oldCounts = counts, oldHashes = hashes;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  hashes = new Int32Array(cap);
  for (let i = 0; i < oldLens.length; i++) {
    const len = oldLens[i];
    if (len === 0) continue;
    const h = oldHashes[i];
    let slot = Math.imul(h ^ (h >>> 16), 2246822519) & mask;
    while (lens[slot] !== 0) slot = (slot + 1) & mask;
    starts[slot] = oldStarts[i];
    lens[slot] = len;
    counts[slot] = oldCounts[i];
    hashes[slot] = h;
  }
}

// Bytewise compare of the words at (aStart, aLen) and (bStart, bLen):
// negative if a comes first, positive if b does, 0 if equal. A word that
// is a prefix of the other comes first.
function compareWords(aStart, aLen, bStart, bLen) {
  const m = aLen < bLen ? aLen : bLen;
  if (m > 48) {
    // Long shared prefixes: let the native memcmp do the walking.
    const r = buf.compare(buf, bStart, bStart + m, aStart, aStart + m);
    if (r !== 0) return r;
  } else {
    for (let i = 0; i < m; i++) {
      const d = buf[aStart + i] - buf[bStart + i];
      if (d !== 0) return d;
    }
  }
  return aLen - bLen;
}

let i = 0;
while (i < n) {
  // Skip whitespace: every separator byte (space, tab, LF, CR) is < 97,
  // every letter a-z is >= 97, and no other byte occurs.
  while (i < n && buf[i] < 97) i++;
  if (i >= n) break;
  const start = i;
  let h = 5381;
  let c;
  while (i < n && (c = buf[i]) >= 97) {
    h = ((h << 5) + h + c) | 0;
    i++;
  }
  const len = i - start;
  let slot = Math.imul(h ^ (h >>> 16), 2246822519) & mask;
  for (;;) {
    const slotLen = lens[slot];
    if (slotLen === 0) {
      if ((distinct + 1) * 10 > cap * 7) {
        grow();
        slot = Math.imul(h ^ (h >>> 16), 2246822519) & mask;
        while (lens[slot] !== 0) slot = (slot + 1) & mask;
      }
      starts[slot] = start;
      lens[slot] = len;
      counts[slot] = 1;
      hashes[slot] = h;
      distinct++;
      break;
    }
    if (slotLen === len && hashes[slot] === h) {
      // Same length and hash: verify the full word before counting it,
      // so a hash collision never merges two different words. Inlined
      // because this runs once per repeated word.
      const s = starts[slot];
      let same = true;
      if (len > 48) {
        same = buf.compare(buf, start, i, s, s + len) === 0;
      } else {
        for (let k = 0; k < len; k++) {
          if (buf[s + k] !== buf[start + k]) { same = false; break; }
        }
      }
      if (same) {
        counts[slot]++;
        break;
      }
    }
    slot = (slot + 1) & mask;
  }
}

// Pick the best ten: count descending, word ascending on ties.
const topStart = new Int32Array(10);
const topLen = new Int32Array(10);
const topCount = new Int32Array(10);
let topN = 0;
for (let slot = 0; slot < cap; slot++) {
  const len = lens[slot];
  if (len === 0) continue;
  const count = counts[slot];
  const start = starts[slot];
  if (topN === 10) {
    const worstCount = topCount[9];
    if (count < worstCount) continue;
    if (count === worstCount &&
        compareWords(start, len, topStart[9], topLen[9]) > 0) continue;
  }
  // Insert into the sorted top list, shifting weaker entries down.
  let pos = topN < 10 ? topN : 9;
  while (pos > 0) {
    const prevCount = topCount[pos - 1];
    if (count < prevCount) break;
    if (count === prevCount &&
        compareWords(start, len, topStart[pos - 1], topLen[pos - 1]) > 0) break;
    if (pos < 10) {
      topStart[pos] = topStart[pos - 1];
      topLen[pos] = topLen[pos - 1];
      topCount[pos] = prevCount;
    }
    pos--;
  }
  topStart[pos] = start;
  topLen[pos] = len;
  topCount[pos] = count;
  if (topN < 10) topN++;
}

let out = '';
for (let k = 0; k < topN; k++) {
  out += buf.toString('latin1', topStart[k], topStart[k] + topLen[k]) +
    ' ' + topCount[k] + '\n';
}

if (outPath !== null) {
  try {
    writeFileSync(outPath, out, { mode: 0o644 });
  } catch {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(outPath, out, { mode: 0o644 });
  }
} else {
  process.stdout.write(out);
}
