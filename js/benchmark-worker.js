// benchmark-worker.js: menjalankan benchmark di background agar halaman tidak freeze.
import { countSolvable, makePuzzles, runBenchmark } from './benchmark-core.js';

// Pesan masuk:
//   { type: 'count' }                              -> { type: 'count', result }
//   { type: 'random', count, seed, algorithms }    -> beberapa 'progress', lalu { type: 'random', summaries }
self.onmessage = ({ data }) => {
  if (data.type === 'count') {
    self.postMessage({ type: 'count', result: countSolvable() });
    return;
  }

  const puzzles = makePuzzles(data.count, data.seed);
  const total = puzzles.length * data.algorithms.length;
  let done = 0;
  const summaries = {};
  for (const algorithm of data.algorithms) {
    summaries[algorithm] = runBenchmark(puzzles, algorithm, () => {
      done++;
      // Kirim progres paling banyak sekitar 100 kali agar halaman tidak kebanjiran pesan.
      if (done % Math.max(1, Math.floor(total / 100)) === 0 || done === total) {
        self.postMessage({ type: 'progress', done, total, algorithm });
      }
    });
  }
  self.postMessage({ type: 'random', summaries, first: puzzles[0] });
};
