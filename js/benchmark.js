// benchmark.js: tampilan halaman benchmark. Perhitungan ada di benchmark-worker.js.
const $ = (id) => document.getElementById(id);
const number = (value, digits = 0) => value.toLocaleString('id-ID', { maximumFractionDigits: digits });
const worker = new Worker(new URL('./benchmark-worker.js', import.meta.url), { type: 'module' });

worker.onmessage = ({ data }) => {
  if (data.type === 'count') showCount(data.result);
  else if (data.type === 'progress') showProgress(data);
  else if (data.type === 'random') showRandom(data.summaries);
};

worker.onerror = () => {
  $('random-status').textContent = 'Benchmark gagal dijalankan. Muat ulang halaman.';
  $('run').disabled = false;
};

function showCount({ total, allArrangements, maxDepth, byDepth }) {
  $('count-total').textContent = `${number(total)} susunan`;
  $('count-detail').textContent =
    `dari ${number(allArrangements)} kemungkinan susunan (${number((total / allArrangements) * 100)}%) dapat diselesaikan, ` +
    `masing-masing paling banyak ${maxDepth} langkah. Sisanya tidak mungkin diselesaikan (inversion ganjil).`;

  const peak = Math.max(...byDepth);
  $('chart').replaceChildren(...byDepth.map((count, depth) => {
    const bar = document.createElement('span');
    bar.style.height = `${Math.max(2, (count / peak) * 100)}%`;
    bar.title = `${depth} langkah: ${number(count)} susunan`;
    return bar;
  }));
  $('depth-table').replaceChildren(...byDepth.map((count, depth) => {
    const row = document.createElement('tr');
    row.innerHTML = `<td>${depth}</td><td>${number(count)}</td>`;
    return row;
  }));
}

function showProgress({ done, total, algorithm }) {
  $('progress').max = total;
  $('progress').value = done;
  $('random-status').textContent = `Menyelesaikan puzzle dengan ${algorithm === 'bfs' ? 'BFS' : 'A*'}... (${done} dari ${total})`;
}

function showRandom(summaries) {
  for (const [algorithm, s] of Object.entries(summaries)) {
    $(`${algorithm}-tested`).textContent = number(s.tested);
    $(`${algorithm}-solved`).textContent = `${number(s.solved)} (${number((s.solved / s.tested) * 100)}%)`;
    $(`${algorithm}-avgMoves`).textContent = number(s.avgMoves, 1);
    $(`${algorithm}-avgNodes`).textContent = number(s.avgNodes);
    $(`${algorithm}-maxNodes`).textContent = number(s.maxNodes);
    $(`${algorithm}-avgTimeMs`).textContent = number(s.avgTimeMs, 1);
    $(`${algorithm}-totalTimeMs`).textContent = number(s.totalTimeMs / 1000, 1);
  }
  const { bfs, astar } = summaries;
  let message = 'Selesai.';
  if (bfs && astar) {
    message += ` Kedua algoritma menyelesaikan ${number(astar.solved)} dari ${number(astar.tested)} puzzle dengan rata-rata langkah sama, ` +
      `tetapi A* memeriksa ${number(bfs.avgNodes / astar.avgNodes, 1)} kali lebih sedikit node.`;
  }
  $('random-status').textContent = message;
  $('progress').hidden = true;
  $('run').disabled = false;
}

$('random-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const algorithms = [...document.querySelectorAll('input[name="algorithm"]:checked')].map((input) => input.value);
  if (algorithms.length === 0) {
    $('random-status').textContent = 'Pilih minimal satu algoritma.';
    return;
  }
  for (const cell of document.querySelectorAll('td[id^="bfs-"], td[id^="astar-"]')) cell.textContent = '-';
  $('run').disabled = true;
  $('progress').hidden = false;
  $('progress').value = 0;
  $('random-status').textContent = 'Memulai benchmark...';
  worker.postMessage({ type: 'random', count: Number($('count').value), seed: Number($('seed').value), algorithms });
});

worker.postMessage({ type: 'count' });
