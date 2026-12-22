// Unit test untuk js/benchmark-core.js. Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countSolvable, makePuzzles, runBenchmark, seededRandom } from '../js/benchmark-core.js';

test('countSolvable menemukan 181.440 susunan dengan maksimal 31 langkah', () => {
  const { total, maxDepth, byDepth } = countSolvable();
  assert.equal(total, 181440);
  assert.equal(maxDepth, 31);
  assert.equal(byDepth.reduce((a, b) => a + b, 0), total);
  assert.deepEqual(byDepth.slice(0, 4), [1, 2, 4, 8]);
  assert.equal(byDepth[31], 2, 'hanya 2 susunan yang butuh 31 langkah');
});

test('seededRandom dengan seed sama menghasilkan urutan sama', () => {
  const a = seededRandom(5);
  const b = seededRandom(5);
  for (let i = 0; i < 10; i++) assert.equal(a(), b());
});

test('makePuzzles membuat jumlah puzzle yang diminta, bisa diulang dengan seed', () => {
  assert.equal(makePuzzles(25, 1).length, 25);
  assert.deepEqual(makePuzzles(5, 9), makePuzzles(5, 9));
});

test('runBenchmark menyelesaikan semua puzzle acak', () => {
  const puzzles = makePuzzles(30, 2027);
  let calls = 0;
  const summary = runBenchmark(puzzles, 'astar', () => calls++);
  assert.equal(calls, 30);
  assert.equal(summary.tested, 30);
  assert.equal(summary.solved, 30);
  assert.ok(summary.avgMoves > 0 && summary.avgNodes > 0);
});
