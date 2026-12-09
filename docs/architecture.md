# Desain Arsitektur 8 Puzzle Solver

## 1. Representasi State

Papan disimpan sebagai **array 9 angka**, dibaca baris per baris (row-major).
Angka `0` adalah kotak kosong.

```
Papan:        Array:
1 2 3
4 0 6   -->   [1, 2, 3, 4, 0, 6, 7, 5, 8]
7 5 8
```

- Index ke posisi: `row = Math.floor(i / 3)`, `col = i % 3`
- Goal state: `[1, 2, 3, 4, 5, 6, 7, 8, 0]`
- Key untuk visited set: `state.join('')`, contoh `"123406758"`.
  String dipakai karena bisa langsung disimpan di `Set`/`Map` JavaScript.

**Alasan:** array 1 dimensi ringan, mudah disalin, dan mudah diubah jadi key.

### Gerakan

Gerakan = menukar kotak kosong dengan tetangganya (atas, bawah, kiri, kanan).
Tetangga setiap index dihitung sekali sebagai tabel:

| Index kosong | Index tetangga |
|---|---|
| 0 | 1, 3 |
| 1 | 0, 2, 4 |
| 2 | 1, 5 |
| 3 | 0, 4, 6 |
| 4 | 1, 3, 5, 7 |
| 5 | 2, 4, 8 |
| 6 | 3, 7 |
| 7 | 4, 6, 8 |
| 8 | 5, 7 |

### Cek Solvable (Inversion Count)

Inversion = pasangan angka (a, b) di mana a muncul sebelum b tetapi a > b
(angka 0 diabaikan). Jika jumlah inversion **genap**, puzzle **solvable**.

Contoh `[1, 2, 3, 4, 0, 6, 7, 5, 8]`: urutan tanpa 0 adalah 1 2 3 4 6 7 5 8.
Inversion: (6, 5) dan (7, 5) = **2** (genap), jadi solvable.

Hanya 9!/2 = **181.440** dari 362.880 susunan yang bisa diselesaikan.
Cek ini mencegah solver mencari solusi yang tidak ada.

## 2. Arsitektur Modul

```mermaid
flowchart LR
    subgraph Browser
        IDX["index.html"] --> UI["ui.js<br/>render papan, event, animasi"]
        UI -- "postMessage(state, algoritma)" --> W["worker.js<br/>Web Worker"]
        W -- "postMessage(hasil)" --> UI
        W --> S["solver.js<br/>BFS, A*"]
        BM["benchmark.html"] --> S
    end
    S --> P["puzzle.js<br/>state, gerakan, cek solvable"]
    UI --> P
    T["tests/solver.test.js<br/>dijalankan dengan Node"] --> S
```

| File | Tanggung jawab | Menyentuh DOM? |
|---|---|---|
| `js/puzzle.js` | Representasi state, gerakan, cek solvable, puzzle acak | Tidak |
| `js/solver.js` | Algoritma BFS dan A* | Tidak |
| `js/worker.js` | Menjalankan solver di background | Tidak |
| `js/ui.js` | Render papan, tombol, animasi, panel hasil | Ya |
| `benchmark.html` | Uji N puzzle acak, tabel hasil | Ya |
| `tests/solver.test.js` | Unit test | Tidak |

**Prinsip:** logika (`puzzle.js`, `solver.js`) dipisah dari tampilan (`ui.js`).
Akibatnya logika bisa dites dengan Node dan dipakai ulang oleh benchmark.

**Web Worker:** BFS bisa memeriksa hingga 181.440 state. Jika dijalankan di
thread utama, halaman akan freeze. Worker menjalankannya di background.

**Format modul:** ES Modules (`import`/`export`), didukung browser dan Node.

### Kontrak Fungsi Solver

```js
solve(start, algorithm) // algorithm: 'bfs' atau 'astar'

// hasil:
{
  found: true,
  path: [[...], [...]],  // urutan state dari start sampai goal
  moves: 2,              // jumlah langkah = path.length - 1
  nodesExpanded: 5,      // jumlah node yang diperiksa
  timeMs: 0.3            // waktu eksekusi
}
```

### Alur Saat Tombol Solve Diklik

```mermaid
sequenceDiagram
    actor User
    participant UI as ui.js
    participant W as worker.js
    participant S as solver.js
    User->>UI: Klik Solve
    UI->>W: postMessage(state, algoritma)
    W->>S: solve(state, algoritma)
    S-->>W: hasil
    W-->>UI: postMessage(hasil)
    UI->>User: Animasi langkah + statistik
```

## 3. Flowchart BFS (Breadth-First Search)

BFS menjelajah **level demi level** menggunakan queue (FIFO). Hasilnya selalu
jumlah langkah **minimum**, tetapi node yang diperiksa sangat banyak.

```mermaid
flowchart TD
    A(["Mulai"]) --> B{"Puzzle solvable?"}
    B -- Tidak --> X(["Selesai: tidak ada solusi"])
    B -- Ya --> C["Masukkan start ke queue<br/>Tandai start visited"]
    C --> D{"Queue kosong?"}
    D -- Ya --> X
    D -- Tidak --> E["Ambil state paling depan queue<br/>nodesExpanded + 1"]
    E --> F{"State = goal?"}
    F -- Ya --> G["Rekonstruksi jalur lewat parent"]
    G --> H(["Selesai: kembalikan hasil"])
    F -- Tidak --> I["Bangkitkan semua tetangga"]
    I --> J["Untuk tetangga yang belum visited:<br/>simpan parent, tandai visited,<br/>masukkan ke belakang queue"]
    J --> D
```

## 4. Flowchart A* (Manhattan Distance)

A* memilih node dengan nilai **f(n) = g(n) + h(n)** terkecil:

- **g(n)**: jumlah langkah dari start ke n
- **h(n)**: perkiraan sisa langkah = Manhattan distance

Manhattan distance = jumlah jarak (baris + kolom) setiap angka 1 sampai 8
ke posisi goal-nya:

```
h = Σ |row_sekarang - row_goal| + |col_sekarang - col_goal|
```

Contoh `[1, 2, 3, 4, 0, 6, 7, 5, 8]`: angka 5 berjarak 1, angka 8 berjarak 1,
yang lain sudah di tempatnya, jadi **h = 2**.

Manhattan distance tidak pernah melebihi jumlah langkah sebenarnya
(*admissible*), sehingga A* tetap menemukan solusi **optimal** dengan node jauh
lebih sedikit daripada BFS.

```mermaid
flowchart TD
    A(["Mulai"]) --> B{"Puzzle solvable?"}
    B -- Tidak --> X(["Selesai: tidak ada solusi"])
    B -- Ya --> C["g(start) = 0, f(start) = h(start)<br/>Masukkan start ke open list (min-heap)"]
    C --> D{"Open list kosong?"}
    D -- Ya --> X
    D -- Tidak --> E["Ambil node dengan f terkecil"]
    E --> K{"Sudah di closed set?"}
    K -- Ya --> D
    K -- Tidak --> L["Masukkan ke closed set<br/>nodesExpanded + 1"]
    L --> F{"State = goal?"}
    F -- Ya --> G["Rekonstruksi jalur lewat parent"]
    G --> H(["Selesai: kembalikan hasil"])
    F -- Tidak --> I["Untuk tiap tetangga: g baru = g + 1"]
    I --> J["Jika g baru lebih kecil dari g lama:<br/>simpan parent, update g,<br/>push ke open list dengan f = g + h"]
    J --> D
```

## 5. Perbandingan BFS vs A*

| Aspek | BFS | A* |
|---|---|---|
| Jenis | Blind search (uninformed) | Heuristic search (informed, AI) |
| Struktur data | Queue (FIFO) | Priority queue (min-heap) |
| Solusi optimal? | Ya | Ya (heuristik admissible) |
| Node diperiksa | Sangat banyak | Jauh lebih sedikit |