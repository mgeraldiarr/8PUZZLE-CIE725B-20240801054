// ui.js: tampilan dan interaksi. Logika papan ada di puzzle.js, pencarian di worker.js.
import { SIZE, GOAL, NEIGHBORS, isGoal, isSolvable, moveTile, parseState, randomState } from './puzzle.js';

const ALGORITHMS = ['bfs', 'astar'];
const NAMES = { bfs: 'BFS', astar: 'A*' };
// Kecepatan tampilan proses: periksa `batch` node, lalu jeda `delay` milidetik.
const SPEEDS = {
  slow: { batch: 1, delay: 500 },
  medium: { batch: 1, delay: 50 },
  fast: { batch: 20, delay: 16 },
  max: { batch: 2000, delay: 0 },
};
const READY = 'Giliranmu: klik kotak bergaris oranye untuk menggesernya.';
const UNSOLVABLE = 'Susunan ini tidak mungkin diselesaikan (inversion ganjil). Coba susunan lain.';
const $ = (id) => document.getElementById(id);

let puzzle = [1, 2, 3, 4, 0, 6, 7, 5, 8]; // soal yang dikirim ke solver
let board = puzzle; // state yang sedang tampil di layar
let path = []; // langkah solusi yang sedang dimuat
let step = 0;
let manualMoves = 0;
let searching = false;
let purpose = 'solve'; // alasan pencarian: 'solve', 'hint', atau 'compare'
let solvedBy = 'astar'; // algoritma yang menghasilkan solusi di `path`
let visual = null; // algoritma yang prosesnya sedang ditampilkan
let hintValue = null; // angka kotak yang disarankan AI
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
  const movable = NEIGHBORS[board.indexOf(0)];
  for (const { value, tile } of tiles) {
    const index = board.indexOf(value);
    tile.style.setProperty('--row', Math.floor(index / SIZE));
    tile.style.setProperty('--col', index % SIZE);
    tile.classList.toggle('correct', GOAL[index] === value);
    tile.classList.toggle('movable', !locked && !isGoal(board) && movable.includes(index));
    tile.classList.toggle('hint', value === hintValue);
    tile.disabled = locked;
  }

  const lastStep = Math.max(path.length - 1, 0);
  $('manual-moves').textContent = manualMoves;
  $('step').textContent = `${step} / ${lastStep}`;
  $('play').textContent = timer === null ? 'Putar' : 'Jeda';

  $('board').classList.toggle('live', visual !== null);
  for (const id of ['solve', 'hint', 'compare', 'run-bfs', 'run-astar', 'shuffle', 'reset', 'apply']) $(id).disabled = locked;
  $('stop').hidden = visual === null;
  $('compare').hidden = visual !== null;
  if (visual === null) delete $('results').dataset.live;
  else $('results').dataset.live = visual;
  $('player').hidden = lastStep === 0;
  $('play').disabled = searching;
  $('first').disabled = $('prev').disabled = locked || step === 0;
  $('last').disabled = $('next').disabled = locked || step === lastStep;
}

const FIELDS = ['moves', 'nodes', 'g', 'h', 'f', 'frontier', 'time'];

function clearColumn(algorithm) {
  for (const field of FIELDS) $(`${algorithm}-${field}`).textContent = '-';
}

function clearResults() {
  ALGORITHMS.forEach(clearColumn);
}

// Ganti soal: hasil dan animasi dari soal lama dihapus.
function setPuzzle(state, moves = 0) {
  puzzle = state;
  board = state;
  path = [];
  step = 0;
  hintValue = null;
  manualMoves = moves;
  clearResults();
  render();
}

function manualMove(tileIndex) {
  if (searching || timer !== null) return;
  const next = moveTile(board, tileIndex);
  if (next === null) return;
  setPuzzle(next, manualMoves + 1);
  setStatus(isGoal(next) ? `Selamat, puzzle selesai dalam ${manualMoves} langkah!` : READY);
}

function search(algorithms, reason) {
  searching = true;
  purpose = reason;
  // Petunjuk berlaku untuk papan yang tampil; lainnya mengulang soal dari awal.
  if (reason === 'hint' && board !== puzzle) setPuzzle(board, manualMoves);
  board = puzzle;
  path = [];
  step = 0;
  hintValue = null;
  setStatus(reason === 'compare' ? 'Membandingkan A* dan BFS...' : 'AI sedang berpikir...');
  render();
  worker.postMessage({ type: 'solve', state: puzzle, algorithms });
}

function showResult({ algorithm, found, moves, nodesExpanded, timeMs }) {
  $(`${algorithm}-moves`).textContent = found ? moves : 'Tidak ada';
  $(`${algorithm}-nodes`).textContent = nodesExpanded.toLocaleString('id-ID');
  $(`${algorithm}-time`).textContent = timeMs.toLocaleString('id-ID', { maximumFractionDigits: 1 });
}

// Tampilkan proses BFS atau A* langkah demi langkah di papan utama.
function visualize(algorithm) {
  searching = true;
  visual = algorithm;
  board = puzzle;
  path = [];
  step = 0;
  hintValue = null;
  clearColumn(algorithm);
  setStatus(`${NAMES[algorithm]} sedang mencari. Papan menampilkan susunan yang sedang diperiksa.`);
  render();
  worker.postMessage({ type: 'visualize', state: puzzle, algorithm, speed: SPEEDS[$('speed').value] });
}

// Angka proses ditulis langsung ke kolom algoritma yang sedang berjalan di tabel hasil.
function showProgress({ algorithm, state, nodesExpanded, g, h, f, frontier }) {
  board = state;
  $(`${algorithm}-nodes`).textContent = nodesExpanded.toLocaleString('id-ID');
  $(`${algorithm}-g`).textContent = g;
  $(`${algorithm}-h`).textContent = h ?? '-';
  $(`${algorithm}-f`).textContent = f ?? '-';
  $(`${algorithm}-frontier`).textContent = frontier.toLocaleString('id-ID');
  render();
}

function finishVisual(result) {
  const name = NAMES[visual];
  searching = false;
  visual = null;
  board = puzzle;
  showResult(result);
  if (!result.found) {
    setStatus(UNSOLVABLE, true);
    render();
  } else if (result.moves === 0) {
    setStatus('Puzzle sudah selesai. Klik Acak puzzle untuk mulai lagi.');
    render();
  } else {
    path = result.path;
    solvedBy = result.algorithm;
    const nodes = result.nodesExpanded.toLocaleString('id-ID');
    setStatus(`${name} memeriksa ${nodes} node dan menemukan solusi ${result.moves} langkah. Ini solusinya.`);
    play();
  }
}

worker.onmessage = ({ data }) => {
  if (data.type === 'progress') {
    if (visual !== null) showProgress(data);
    return;
  }
  if (data.type === 'done') {
    finishVisual(data.result);
    return;
  }
  if (data.type === 'stopped') {
    if (visual === null) return; // pencarian sudah selesai sebelum dihentikan
    searching = false;
    visual = null;
    board = puzzle;
    setStatus('Pencarian dihentikan.');
    render();
    return;
  }

  const { results } = data;
  searching = false;
  results.forEach(showResult);

  const result = results.find(({ algorithm }) => algorithm === 'astar');
  if (result.moves < 1) {
    setStatus(result.found ? 'Puzzle sudah selesai. Klik Acak puzzle untuk mulai lagi.' : UNSOLVABLE, !result.found);
    render();
  } else if (purpose === 'hint') {
    // Kotak yang harus digeser = isi posisi yang menjadi kosong di langkah berikutnya.
    hintValue = board[result.path[1].indexOf(0)];
    setStatus(`Petunjuk AI: geser kotak ${hintValue}. Sisa ${result.moves} langkah.`);
    render();
  } else {
    path = result.path;
    solvedBy = 'astar';
    if (purpose === 'solve') {
      setStatus(`AI menemukan jalan tersingkat: ${result.moves} langkah. Perhatikan papannya.`);
      play();
    } else {
      const bfs = results.find(({ algorithm }) => algorithm === 'bfs');
      const ratio = (bfs.nodesExpanded / result.nodesExpanded).toLocaleString('id-ID', { maximumFractionDigits: 1 });
      setStatus(`Keduanya butuh ${result.moves} langkah, tetapi BFS memeriksa ${ratio} kali lebih banyak node daripada A*.`);
      render();
    }
  }
};

worker.onerror = () => {
  searching = false;
  visual = null;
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
      setStatus(`${solvedBy === 'astar' ? 'AI (A*)' : 'BFS'} menyelesaikan puzzle dalam ${step} langkah!`);
    } else {
      timer = setTimeout(tick, Number($('delay').value));
    }
  };
  timer = setTimeout(tick, Number($('delay').value));
  render();
}

$('solve').addEventListener('click', () => search(['astar'], 'solve'));
$('hint').addEventListener('click', () => search(['astar'], 'hint'));
$('compare').addEventListener('click', () => search(['bfs', 'astar'], 'compare'));
$('run-bfs').addEventListener('click', () => visualize('bfs'));
$('run-astar').addEventListener('click', () => visualize('astar'));
$('stop').addEventListener('click', () => worker.postMessage({ type: 'stop' }));
$('speed').addEventListener('change', () => {
  if (visual !== null) worker.postMessage({ type: 'speed', speed: SPEEDS[$('speed').value] });
});
$('shuffle').addEventListener('click', () => {
  setPuzzle(randomState());
  setStatus(READY);
});
$('reset').addEventListener('click', () => {
  setPuzzle([...GOAL]);
  setStatus('Papan kembali ke target. Klik Acak puzzle untuk mulai lagi.');
});

$('input-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const state = parseState($('input').value);
  if (state === null) {
    setStatus('Input salah. Masukkan angka 0 sampai 8, masing-masing satu kali.', true);
  } else if (!isSolvable(state)) {
    setStatus(UNSOLVABLE, true);
  } else {
    setPuzzle(state);
    setStatus('Susunan diterapkan. Klik Selesaikan dengan AI atau Bandingkan.');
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

$('help-open').addEventListener('click', () => $('help').showModal());
// Klik di luar jendela bantuan juga menutupnya.
$('help').addEventListener('click', (event) => {
  const { left, right, top, bottom } = $('help').getBoundingClientRect();
  const { clientX: x, clientY: y, detail } = event;
  // detail bernilai 0 jika tombol ditekan lewat keyboard
  if (detail > 0 && (x < left || x > right || y < top || y > bottom)) $('help').close();
});

// Tombol panah menggeser kotak ke ruang kosong, misalnya panah atas
// menggeser kotak di bawah ruang kosong ke atas.
const ARROWS = { ArrowUp: SIZE, ArrowDown: -SIZE, ArrowLeft: 1, ArrowRight: -1 };
document.addEventListener('keydown', (event) => {
  if (!(event.key in ARROWS) || ['INPUT', 'SELECT'].includes(event.target.tagName) || $('help').open) return;
  event.preventDefault();
  manualMove(board.indexOf(0) + ARROWS[event.key]);
});

render();
setStatus(READY);
