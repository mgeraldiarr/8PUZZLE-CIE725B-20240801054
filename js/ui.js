// ui.js: tampilan dan interaksi. Logika papan ada di puzzle.js, pencarian di worker.js.
import { SIZE, GOAL, isGoal, isSolvable, moveTile, parseState, randomState } from './puzzle.js';

const NAMES = { bfs: 'BFS', astar: 'A*' };
const $ = (id) => document.getElementById(id);

let puzzle = [1, 2, 3, 4, 0, 6, 7, 5, 8]; // soal yang dikirim ke solver
let board = puzzle; // state yang sedang tampil di layar
let path = []; // langkah solusi yang sedang dimuat
let step = 0;
let manualMoves = 0;
let searching = false;
let autoPlay = false;
let timer = null; // tidak null selama animasi berjalan

const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

// Buat 8 kotak sekali saja; selanjutnya hanya posisinya yang berubah.
const tiles = GOAL.filter((value) => value !== 0).map((value) => {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'tile';
  tile.textContent = value;
  tile.setAttribute('aria-label', `Kotak ${value}`);
  tile.addEventListener('click', () => manualMove(board.indexOf(value)));
  $('board').append(tile);
  return { value, tile };
});

function setStatus(message, isError = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', isError);
}

// Samakan seluruh tampilan dengan isi variabel di atas.
function render() {
  const locked = searching || timer !== null;
  for (const { value, tile } of tiles) {
    const index = board.indexOf(value);
    tile.style.setProperty('--row', Math.floor(index / SIZE));
    tile.style.setProperty('--col', index % SIZE);
    tile.classList.toggle('correct', GOAL[index] === value);
    tile.disabled = locked;
  }

  const lastStep = Math.max(path.length - 1, 0);
  $('manual-moves').textContent = manualMoves;
  $('step').textContent = `${step} / ${lastStep}`;
  $('play').textContent = timer === null ? 'Putar' : 'Jeda';

  for (const id of ['solve', 'compare', 'shuffle', 'reset', 'apply']) $(id).disabled = locked;
  $('play').disabled = searching || lastStep === 0;
  $('first').disabled = $('prev').disabled = locked || step === 0;
  $('last').disabled = $('next').disabled = locked || step === lastStep;
}

function clearResults() {
  for (const algorithm of Object.keys(NAMES)) {
    for (const field of ['moves', 'nodes', 'time']) $(`${algorithm}-${field}`).textContent = '-';
  }
}

// Ganti soal: hasil dan animasi dari soal lama dihapus.
function setPuzzle(state, moves = 0) {
  puzzle = state;
  board = state;
  path = [];
  step = 0;
  manualMoves = moves;
  clearResults();
  render();
}

function manualMove(tileIndex) {
  if (searching || timer !== null) return;
  const next = moveTile(board, tileIndex);
  if (next === null) return;
  setPuzzle(next, manualMoves + 1);
  setStatus(isGoal(next) ? 'Puzzle selesai!' : 'Siap. Klik kotak di sebelah ruang kosong.');
}

function search(algorithms, playWhenDone) {
  searching = true;
  autoPlay = playWhenDone;
  board = puzzle;
  path = [];
  step = 0;
  setStatus(`Mencari solusi dengan ${algorithms.map((a) => NAMES[a]).join(' dan ')}...`);
  render();
  worker.postMessage({ state: puzzle, algorithms });
}

worker.onmessage = (event) => {
  const results = event.data;
  searching = false;
  for (const { algorithm, found, moves, nodesExpanded, timeMs } of results) {
    $(`${algorithm}-moves`).textContent = found ? moves : 'Tidak ada';
    $(`${algorithm}-nodes`).textContent = nodesExpanded.toLocaleString('id-ID');
    $(`${algorithm}-time`).textContent = timeMs.toLocaleString('id-ID', { maximumFractionDigits: 1 });
  }

  const result = results.at(-1);
  path = result.path;
  if (!result.found) setStatus('Puzzle ini tidak bisa diselesaikan (inversion ganjil).', true);
  else if (result.moves === 0) setStatus('Papan sudah dalam posisi selesai.');
  else setStatus(`Solusi ditemukan: ${result.moves} langkah.`);

  if (autoPlay && result.moves > 0) play();
  else render();
};

worker.onerror = () => {
  searching = false;
  setStatus('Solver gagal dijalankan. Muat ulang halaman.', true);
  render();
};

function goToStep(target) {
  step = target;
  board = path[step];
  render();
}

function pause() {
  clearTimeout(timer);
  timer = null;
  render();
}

function play() {
  if (step === path.length - 1) goToStep(0);
  const tick = () => {
    goToStep(step + 1);
    if (step === path.length - 1) {
      pause();
      setStatus(`Puzzle selesai dalam ${step} langkah!`);
    } else {
      timer = setTimeout(tick, Number($('delay').value));
    }
  };
  timer = setTimeout(tick, Number($('delay').value));
  render();
}

$('solve').addEventListener('click', () => {
  search([document.querySelector('input[name="algorithm"]:checked').value], true);
});
$('compare').addEventListener('click', () => search(['bfs', 'astar'], false));
$('shuffle').addEventListener('click', () => {
  setPuzzle(randomState());
  setStatus('Puzzle acak siap. Klik Solve atau geser sendiri.');
});
$('reset').addEventListener('click', () => {
  setPuzzle([...GOAL]);
  setStatus('Papan kembali ke posisi selesai.');
});

$('input-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const state = parseState($('input').value);
  if (state === null) {
    setStatus('Input salah. Masukkan angka 0 sampai 8, masing-masing satu kali.', true);
  } else if (!isSolvable(state)) {
    setStatus('Puzzle ini tidak bisa diselesaikan (inversion ganjil).', true);
  } else {
    setPuzzle(state);
    setStatus('Puzzle dari input siap. Klik Solve.');
  }
});

$('play').addEventListener('click', () => (timer === null ? play() : pause()));
$('first').addEventListener('click', () => goToStep(0));
$('prev').addEventListener('click', () => goToStep(step - 1));
$('next').addEventListener('click', () => goToStep(step + 1));
$('last').addEventListener('click', () => goToStep(path.length - 1));
$('delay').addEventListener('input', () => {
  $('delay-text').textContent = $('delay').value;
});

// Tombol panah menggeser kotak ke ruang kosong, misalnya panah atas
// menggeser kotak di bawah ruang kosong ke atas.
const ARROWS = { ArrowUp: SIZE, ArrowDown: -SIZE, ArrowLeft: 1, ArrowRight: -1 };
document.addEventListener('keydown', (event) => {
  if (!(event.key in ARROWS) || event.target.tagName === 'INPUT') return;
  event.preventDefault();
  manualMove(board.indexOf(0) + ARROWS[event.key]);
});

render();
setStatus('Siap. Klik kotak di sebelah ruang kosong.');
