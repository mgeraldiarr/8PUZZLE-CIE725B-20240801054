// solver.js: algoritma pencarian solusi 8 Puzzle (tanpa DOM).
import { toKey, isGoal, isSolvable, neighbors } from './puzzle.js';

// Ubah key string kembali menjadi array state.
function fromKey(key) {
    return key.split('').map(Number);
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
export function bfs(start) {
    const startTime = performance.now();
    if (!isSolvable(start)) return makeResult('bfs', null, 0, startTime);

    const startKey = toKey(start);
    const parent = new Map([[startKey, null]]); // sekaligus berfungsi sebagai visited set
    const queue = [start];
    let head = 0; // pointer depan queue; lebih cepat daripada queue.shift()
    let nodesExpanded = 0;

    while (head < queue.length) {
        const state = queue[head++];
        nodesExpanded++;
        const key = toKey(state);

        if (isGoal(state)) {
            return makeResult('bfs', reconstructPath(parent, key), nodesExpanded, startTime);
        }

        for (const next of neighbors(state)) {
            const nextKey = toKey(next);
            if (!parent.has(nextKey)) {
                parent.set(nextKey, key);
                queue.push(next);
            }
        }
    }
    return makeResult('bfs', null, nodesExpanded, startTime);
}

// Pintu masuk tunggal untuk UI, worker, benchmark, dan test.
export function solve(start, algorithm = 'bfs') {
    if (algorithm === 'bfs') return bfs(start);
    throw new Error(`Algoritma tidak dikenal: ${algorithm}`);
}