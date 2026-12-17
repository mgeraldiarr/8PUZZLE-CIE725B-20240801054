// worker.js: menjalankan solver di background agar halaman tidak freeze.
import { solve } from './solver.js';

// Pesan masuk: { state, algorithms }, pesan keluar: array hasil solve().
self.onmessage = (event) => {
  const { state, algorithms } = event.data;
  self.postMessage(algorithms.map((algorithm) => solve(state, algorithm)));
};
