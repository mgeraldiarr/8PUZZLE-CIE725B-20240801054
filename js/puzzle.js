// puzzle.js: logika papan 8 Puzzle (tanpa DOM).
// Representasi state: array 9 angka, dibaca baris per baris, 0 = kotak kosong.

export const SIZE = 3;
export const GOAL = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 0]);

// Index tetangga untuk setiap posisi kotak kosong (lihat docs/architecture.md).
export const NEIGHBORS = Object.freeze([
    [1, 3], [0, 2, 4], [1, 5],
    [0, 4, 6], [1, 3, 5, 7], [2, 4, 8],
    [3, 7], [4, 6, 8], [5, 7],
]);

// Ubah state menjadi string agar bisa dipakai sebagai key di Set/Map.
export function toKey(state) {
    return state.join('');
}

export function isGoal(state) {
    return state.every((value, i) => value === GOAL[i]);
}

// State valid jika berisi tepat angka 0 sampai 8, masing-masing satu kali.
export function isValid(state) {
    if (!Array.isArray(state) || state.length !== 9) return false;
    const sorted = [...state].sort((a, b) => a - b);
    return sorted.every((value, i) => value === i);
}

// Hitung pasangan (a, b) dengan a sebelum b tetapi a > b, mengabaikan 0.
export function countInversions(state) {
    const tiles = state.filter((value) => value !== 0);
    let inversions = 0;
    for (let i = 0; i < tiles.length; i++) {
        for (let j = i + 1; j < tiles.length; j++) {
            if (tiles[i] > tiles[j]) inversions++;
        }
    }
    return inversions;
}

// Untuk papan 3x3: jumlah inversion genap berarti solvable.
export function isSolvable(state) {
    return countInversions(state) % 2 === 0;
}

// Geser kotak di tileIndex ke ruang kosong.
// Mengembalikan state baru, atau null jika kotak tidak bersebelahan dengan ruang kosong.
export function moveTile(state, tileIndex) {
    const blank = state.indexOf(0);
    if (!NEIGHBORS[blank].includes(tileIndex)) return null;
    const next = state.slice();
    next[blank] = next[tileIndex];
    next[tileIndex] = 0;
    return next;
}

// Semua state yang bisa dicapai dengan satu gerakan.
export function neighbors(state) {
    const blank = state.indexOf(0);
    return NEIGHBORS[blank].map((tileIndex) => moveTile(state, tileIndex));
}

// Puzzle acak yang pasti solvable dan bukan goal.
// rng bisa diganti fungsi acak ber-seed agar benchmark bisa diulang.
export function randomState(rng = Math.random) {
    let state;
    do {
        state = GOAL.slice();
        // Fisher-Yates shuffle
        for (let i = state.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [state[i], state[j]] = [state[j], state[i]];
        }
        if (!isSolvable(state)) {
            // Menukar dua kotak bukan 0 membalik paritas inversion, jadi menjadi solvable.
            const a = state[0] !== 0 ? 0 : 2;
            const b = state[1] !== 0 ? 1 : 2;
            [state[a], state[b]] = [state[b], state[a]];
        }
    } while (isGoal(state));
    return state;
}

// Baca input teks seperti "1,2,3,4,0,6,7,5,8" atau "123406758".
// Mengembalikan state, atau null jika tidak valid.
export function parseState(text) {
    const digits = String(text).match(/\d/g) || [];
    const state = digits.map(Number);
    return isValid(state) ? state : null;
}