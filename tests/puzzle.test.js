// Unit test untuk js/puzzle.js. Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GOAL, isGoal, isValid, countInversions, isSolvable, moveTile, neighbors, randomState, parseState, toKey,
} from '../js/puzzle.js';
import { seededRandom } from '../js/benchmark-core.js';

const EASY = [1, 2, 3, 4, 0, 6, 7, 5, 8];

test('isGoal hanya benar untuk susunan target', () => {
  assert.equal(isGoal([...GOAL]), true);
  assert.equal(isGoal(EASY), false);
});

test('isValid menolak susunan yang salah', () => {
  assert.equal(isValid(EASY), true);
  assert.equal(isValid([1, 2, 3]), false, 'kurang dari 9 angka');
  assert.equal(isValid([1, 1, 3, 4, 0, 6, 7, 5, 8]), false, 'ada angka ganda');
  assert.equal(isValid([1, 2, 3, 4, 9, 6, 7, 5, 8]), false, 'angka di luar 0-8');
  assert.equal(isValid('123406758'), false, 'bukan array');
});

test('countInversions menghitung pasangan terbalik tanpa angka 0', () => {
  assert.equal(countInversions([...GOAL]), 0);
  assert.equal(countInversions(EASY), 2); // (6,5) dan (7,5)
  assert.equal(countInversions([8, 6, 7, 2, 5, 4, 3, 0, 1]), 24); // 7+5+5+1+3+2+1
});

test('isSolvable: inversion genap bisa diselesaikan, ganjil tidak', () => {
  assert.equal(isSolvable(EASY), true);
  assert.equal(isSolvable([1, 2, 3, 4, 5, 6, 8, 7, 0]), false);
});

test('moveTile hanya menggeser kotak yang bersebelahan dengan ruang kosong', () => {
  assert.deepEqual(moveTile(EASY, 7), [1, 2, 3, 4, 5, 6, 7, 0, 8]);
  assert.equal(moveTile(EASY, 0), null, 'kotak pojok tidak bersebelahan');
});

test('moveTile tidak mengubah state lama', () => {
  const before = EASY.slice();
  moveTile(EASY, 7);
  assert.deepEqual(EASY, before);
});

test('neighbors: pojok 2, sisi 3, tengah 4 tetangga', () => {
  assert.equal(neighbors([0, 1, 2, 3, 4, 5, 6, 7, 8]).length, 2);
  assert.equal(neighbors([1, 0, 2, 3, 4, 5, 6, 7, 8]).length, 3);
  assert.equal(neighbors(EASY).length, 4);
});

test('randomState selalu valid, solvable, dan bukan target', () => {
  const rng = seededRandom(1);
  for (let i = 0; i < 1000; i++) {
    const state = randomState(rng);
    assert.ok(isValid(state) && isSolvable(state) && !isGoal(state), toKey(state));
  }
});

test('randomState dengan seed sama menghasilkan puzzle sama', () => {
  assert.deepEqual(randomState(seededRandom(42)), randomState(seededRandom(42)));
});

test('parseState membaca berbagai format input', () => {
  assert.deepEqual(parseState('1,2,3,4,0,6,7,5,8'), EASY);
  assert.deepEqual(parseState('123406758'), EASY);
  assert.deepEqual(parseState('1 2 3 4 0 6 7 5 8'), EASY);
  assert.equal(parseState('1,2,3'), null);
  assert.equal(parseState('abc'), null);
});
