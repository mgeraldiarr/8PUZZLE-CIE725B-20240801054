// Unit test untuk js/solver.js. Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { solve, manhattan, searchSteps } from '../js/solver.js';
import { GOAL, isGoal, neighbors, toKey } from '../js/puzzle.js';
import { makePuzzles } from '../js/benchmark-core.js';

const EASY = [1, 2, 3, 4, 0, 6, 7, 5, 8];
const HARDEST = [8, 6, 7, 2, 5, 4, 3, 0, 1]; // salah satu puzzle tersulit: 31 langkah
const UNSOLVABLE = [1, 2, 3, 4, 5, 6, 8, 7, 0];

// Jalur valid: dimulai dari start, berakhir di goal, dan tiap langkah adalah gerakan sah.
function assertValidPath(path, start) {
  assert.deepEqual(path[0], start);
  assert.ok(isGoal(path.at(-1)));
  for (let i = 1; i < path.length; i++) {
    const legal = neighbors(path[i - 1]).some((next) => toKey(next) === toKey(path[i]));
    assert.ok(legal, `langkah ${i} tidak sah`);
  }
}

for (const algorithm of ['bfs', 'astar']) {
  test(`${algorithm}: puzzle yang sudah selesai butuh 0 langkah`, () => {
    const result = solve([...GOAL], algorithm);
    assert.equal(result.found, true);
    assert.equal(result.moves, 0);
  });

  test(`${algorithm}: puzzle mudah selesai dalam 2 langkah dengan jalur valid`, () => {
    const result = solve(EASY, algorithm);
    assert.equal(result.moves, 2);
    assertValidPath(result.path, EASY);
  });

  test(`${algorithm}: puzzle tidak solvable langsung ditolak`, () => {
    const result = solve(UNSOLVABLE, algorithm);
    assert.equal(result.found, false);
    assert.equal(result.moves, -1);
    assert.equal(result.nodesExpanded, 0);
  });

  test(`${algorithm}: puzzle tersulit selesai dalam 31 langkah`, () => {
    const result = solve(HARDEST, algorithm);
    assert.equal(result.moves, 31);
    assertValidPath(result.path, HARDEST);
  });
}

test('BFS memeriksa semua 181.440 susunan untuk puzzle tersulit', () => {
  assert.equal(solve(HARDEST, 'bfs').nodesExpanded, 181440);
});

test('A* sama optimalnya dengan BFS, tetapi memeriksa lebih sedikit node', () => {
  for (const puzzle of makePuzzles(20, 7)) {
    const bfs = solve(puzzle, 'bfs');
    const astar = solve(puzzle, 'astar');
    assert.equal(astar.moves, bfs.moves, toKey(puzzle));
    assert.ok(astar.nodesExpanded <= bfs.nodesExpanded, toKey(puzzle));
  }
});

test('manhattan: 0 di goal, 2 untuk puzzle mudah, tidak melebihi langkah sebenarnya', () => {
  assert.equal(manhattan([...GOAL]), 0);
  assert.equal(manhattan(EASY), 2);
  for (const puzzle of makePuzzles(20, 3)) {
    assert.ok(manhattan(puzzle) <= solve(puzzle, 'astar').moves, 'heuristik harus admissible');
  }
});

test('searchSteps memberi satu laporan untuk setiap node yang diperiksa', () => {
  const steps = searchSteps(EASY, 'astar');
  const reports = [];
  let item = steps.next();
  while (!item.done) {
    reports.push(item.value);
    item = steps.next();
  }
  assert.equal(reports.length, item.value.nodesExpanded);
  assert.deepEqual(reports.map((r) => r.f), [2, 2, 2]);
});

test('algoritma yang tidak dikenal menimbulkan error', () => {
  assert.throws(() => solve(EASY, 'dfs'), /Algoritma tidak dikenal/);
});
