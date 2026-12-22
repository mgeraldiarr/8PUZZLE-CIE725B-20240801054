// benchmark-core.js: perhitungan benchmark (tanpa DOM), dipakai benchmark-worker.js dan test.
import { GOAL, toKey, neighbors, randomState } from './puzzle.js';
import { solve } from './solver.js';

// Pembangkit angka acak ber-seed (mulberry32): seed sama = puzzle sama,
// sehingga hasil benchmark bisa diulang persis.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Hitung SEMUA susunan yang bisa diselesaikan dengan BFS mundur dari goal.
// Gerakan bisa dibalik, jadi jarak dari goal = jumlah langkah minimum ke goal.
// byDepth[d] = banyak susunan yang butuh tepat d langkah.
export function countSolvable() {
  const seen = new Set([toKey(GOAL)]);
  let level = [GOAL.slice()];
  const byDepth = [];
  while (level.length > 0) {
    byDepth.push(level.length);
    const next = [];
    for (const state of level) {
      for (const neighbor of neighbors(state)) {
        const key = toKey(neighbor);
        if (!seen.has(key)) {
          seen.add(key);
          next.push(neighbor);
        }
      }
    }
    level = next;
  }
  return { total: seen.size, allArrangements: 362880, maxDepth: byDepth.length - 1, byDepth };
}

// Buat `count` puzzle acak (pasti solvable) dari seed tertentu.
export function makePuzzles(count, seed) {
  const rng = seededRandom(seed);
  return Array.from({ length: count }, () => randomState(rng));
}

// Ringkas hasil satu algoritma pada banyak puzzle.
export function summarize(results) {
  const solved = results.filter((r) => r.found);
  const average = (pick) => (solved.length ? solved.reduce((sum, r) => sum + pick(r), 0) / solved.length : 0);
  return {
    tested: results.length,
    solved: solved.length,
    avgMoves: average((r) => r.moves),
    avgNodes: average((r) => r.nodesExpanded),
    maxNodes: Math.max(0, ...solved.map((r) => r.nodesExpanded)),
    avgTimeMs: average((r) => r.timeMs),
    totalTimeMs: results.reduce((sum, r) => sum + r.timeMs, 0),
  };
}

// Jalankan algoritma pada semua puzzle. onEach(i) dipanggil setelah puzzle ke-i selesai.
export function runBenchmark(puzzles, algorithm, onEach = () => {}) {
  const results = puzzles.map((puzzle, i) => {
    const result = solve(puzzle, algorithm);
    onEach(i + 1);
    return result;
  });
  return summarize(results);
}
