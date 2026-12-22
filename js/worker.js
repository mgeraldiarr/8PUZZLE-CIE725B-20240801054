// worker.js: menjalankan solver di background agar halaman tidak freeze.
import { solve, searchSteps } from './solver.js';

let job = null; // pencarian yang sedang ditampilkan langkah demi langkah

// Pesan masuk:
//   { type: 'solve', state, algorithms }      -> { type: 'results', results }
//   { type: 'visualize', state, algorithm, speed } -> beberapa 'progress', lalu 'done'
//   { type: 'speed', speed }                  ubah kecepatan pencarian yang berjalan
//   { type: 'stop' }                          -> { type: 'stopped' }
self.onmessage = ({ data }) => {
  if (data.type === 'solve') {
    const results = data.algorithms.map((algorithm) => solve(data.state, algorithm));
    self.postMessage({ type: 'results', results });
  } else if (data.type === 'visualize') {
    stopJob();
    job = { algorithm: data.algorithm, steps: searchSteps(data.state, data.algorithm), speed: data.speed, activeMs: 0, timer: null };
    tick();
  } else if (data.type === 'speed') {
    if (job) job.speed = data.speed;
  } else if (data.type === 'stop') {
    stopJob();
    self.postMessage({ type: 'stopped' });
  }
};

function stopJob() {
  if (job) clearTimeout(job.timer);
  job = null;
}

// Periksa sejumlah node (speed.batch), kirim node terakhir ke halaman,
// lalu tunggu speed.delay milidetik sebelum lanjut.
function tick() {
  const startTime = performance.now();
  let item;
  let latest;
  for (let i = 0; i < job.speed.batch; i++) {
    item = job.steps.next();
    if (item.done) break;
    latest = item.value;
  }
  job.activeMs += performance.now() - startTime; // waktu hitung saja, tanpa jeda tampilan

  if (latest) self.postMessage({ type: 'progress', algorithm: job.algorithm, ...latest });
  if (item.done) {
    const result = { ...item.value, timeMs: job.activeMs };
    job = null;
    self.postMessage({ type: 'done', result });
  } else {
    job.timer = setTimeout(tick, job.speed.delay);
  }
}
