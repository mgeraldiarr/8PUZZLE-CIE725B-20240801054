// solver.js: algoritma pencarian solusi 8 Puzzle (tanpa DOM).
import { SIZE, toKey, isGoal, isSolvable, neighbors } from "./puzzle.js";

// Ubah key string kembali menjadi array state.
function fromKey(key) {
  return key.split("").map(Number);
}

// Telusuri parent dari goal kembali ke start, lalu balik urutannya.
function reconstructPath(parent, goalKey) {
  const path = [];
  for (let key = goalKey; key !== null; key = parent.get(key)) {
    path.push(fromKey(key));
  }
  return path.reverse();
}

// Bentuk hasil yang sama untuk semua algoritma (lihat docs/architecture.md).
function makeResult(algorithm, path, nodesExpanded, startTime) {
  return {
    algorithm,
    found: path !== null,
    path: path ?? [],
    moves: path ? path.length - 1 : -1,
    nodesExpanded,
    timeMs: performance.now() - startTime,
  };
}

// Breadth-First Search: jelajahi state level demi level memakai queue (FIFO).
// Selalu menemukan solusi dengan jumlah langkah minimum.
// Generator: berhenti (yield) setiap kali satu node diperiksa agar prosesnya
// bisa ditampilkan di layar; nilai return-nya adalah hasil akhir.
export function* bfsSteps(start) {
  const startTime = performance.now();
  if (!isSolvable(start)) return makeResult("bfs", null, 0, startTime);

  const startKey = toKey(start);
  const parent = new Map([[startKey, null]]); // sekaligus berfungsi sebagai visited set
  const queue = [{ state: start, depth: 0 }];
  let head = 0; // pointer depan queue; lebih cepat daripada queue.shift()
  let nodesExpanded = 0;

  while (head < queue.length) {
    const { state, depth } = queue[head++];
    nodesExpanded++;
    const key = toKey(state);
    yield { state, nodesExpanded, g: depth, frontier: queue.length - head };

    if (isGoal(state)) {
      return makeResult(
        "bfs",
        reconstructPath(parent, key),
        nodesExpanded,
        startTime,
      );
    }

    for (const next of neighbors(state)) {
      const nextKey = toKey(next);
      if (!parent.has(nextKey)) {
        parent.set(nextKey, key);
        queue.push({ state: next, depth: depth + 1 });
      }
    }
  }
  return makeResult("bfs", null, nodesExpanded, startTime);
}

// Manhattan distance: total jarak (baris + kolom) setiap angka ke posisi goal.
// Angka 0 tidak dihitung agar heuristik tetap admissible.
export function manhattan(state) {
  let distance = 0;
  for (let i = 0; i < state.length; i++) {
    const value = state[i];
    if (value === 0) continue;
    const goalIndex = value - 1;
    distance += Math.abs(Math.floor(i / SIZE) - Math.floor(goalIndex / SIZE));
    distance += Math.abs((i % SIZE) - (goalIndex % SIZE));
  }
  return distance;
}

// MinHeap untuk A*: selalu periksa node dengan f terkecil lebih dulu.
class MinHeap {
  constructor() {
    this.heap = [];
  }

  get size() {
    return this.heap.length;
  }

  push(node) {
    const items = this.heap;
    items.push(node);
    let i = items.length - 1;
    while (i > 0) {
      const up = Math.floor((i - 1) / 2);
      if (items[up].f <= items[i].f) break;
      [items[up], items[i]] = [items[i], items[up]];
      i = up;
    }
  }

  pop() {
    const items = this.heap;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      while (true) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && items[left].f < items[smallest].f)
          smallest = left;
        if (right < items.length && items[right].f < items[smallest].f)
          smallest = right;
        if (smallest === i) break;
        [items[smallest], items[i]] = [items[i], items[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}

// A*: selalu periksa node dengan f(n) = g(n) + h(n) terkecil lebih dulu.
// g = langkah dari start, h = Manhattan distance ke goal.
// Generator, sama seperti bfsSteps.
export function* astarSteps(start) {
  const startTime = performance.now();
  if (!isSolvable(start)) return makeResult("astar", null, 0, startTime);

  const startKey = toKey(start);
  const parent = new Map([[startKey, null]]);
  const bestG = new Map([[startKey, 0]]); // g terkecil yang diketahui untuk setiap state
  const closed = new Set(); // state yang sudah selesai diperiksa
  const open = new MinHeap();
  open.push({ state: start, g: 0, f: manhattan(start) });
  let nodesExpanded = 0;

  while (open.size > 0) {
    const { state, g, f } = open.pop();
    const key = toKey(state);
    if (closed.has(key)) continue; // salinan lama dengan f lebih besar
    closed.add(key);
    nodesExpanded++;
    yield { state, nodesExpanded, g, h: f - g, f, frontier: open.size };

    if (isGoal(state)) {
      return makeResult(
        "astar",
        reconstructPath(parent, key),
        nodesExpanded,
        startTime,
      );
    }

    for (const next of neighbors(state)) {
      const nextKey = toKey(next);
      const nextG = g + 1;
      if (nextG < (bestG.get(nextKey) ?? Infinity)) {
        bestG.set(nextKey, nextG);
        parent.set(nextKey, key);
        open.push({ state: next, g: nextG, f: nextG + manhattan(next) });
      }
    }
  }
  return makeResult("astar", null, nodesExpanded, startTime);
}

// Generator pencarian sesuai nama algoritma.
export function searchSteps(start, algorithm) {
  if (algorithm === "bfs") return bfsSteps(start);
  if (algorithm === "astar") return astarSteps(start);
  throw new Error(`Algoritma tidak dikenal: ${algorithm}`);
}

// Jalankan generator sampai selesai tanpa jeda, lalu kembalikan hasil akhirnya.
function runToEnd(steps) {
  let item = steps.next();
  while (!item.done) item = steps.next();
  return item.value;
}

export function bfs(start) {
  return runToEnd(bfsSteps(start));
}

export function astar(start) {
  return runToEnd(astarSteps(start));
}

// Pintu masuk tunggal untuk UI, worker, benchmark, dan test.
export function solve(start, algorithm = "bfs") {
  return runToEnd(searchSteps(start, algorithm));
}
