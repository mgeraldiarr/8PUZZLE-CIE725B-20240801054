# 8 Puzzle Solver

Tugas Besar mata kuliah **CIE725B**: aplikasi web 8 Puzzle dengan solver
**BFS** (Breadth-First Search) dan **A\*** (heuristik Manhattan distance).

- **Nama:** Muhammad Geraldi Arisyi
- **NIM:** 20240801054

## Demo

https://mgeraldiarr.github.io/8PUZZLE-CIE725B-20240801054/

## Fitur

- Papan 8 Puzzle interaktif (klik atau tombol panah)
- Solver **BFS** dan **A\*** (heuristik Manhattan distance)
- Selesaikan otomatis dengan AI (A\*) dan petunjuk satu langkah
- Tampilan proses pencarian BFS dan A\* langkah demi langkah
- Perbandingan BFS vs A\*: langkah, node diperiksa, waktu
- [Benchmark](https://mgeraldiarr.github.io/8PUZZLE-CIE725B-20240801054/benchmark.html):
  jumlah susunan yang bisa diselesaikan dan uji puzzle acak

## Jumlah problem yang dapat diselesaikan

- **181.440** dari 362.880 susunan papan (50%) dapat diselesaikan;
  sisanya tidak mungkin diselesaikan (inversion ganjil).
- Setiap susunan yang bisa diselesaikan butuh paling banyak **31 langkah**.
- Uji 20 puzzle acak (seed 2027): BFS dan A\* menyelesaikan 20/20 puzzle
  dengan rata-rata 22,5 langkah, tetapi A\* memeriksa sekitar 99 kali lebih sedikit node.

## Cara Menjalankan

1. Clone repo:
   `git clone https://github.com/mgeraldiarr/8PUZZLE-CIE725B-20240801054.git`
2. Buka folder di VS Code, lalu jalankan `index.html` dengan ekstensi **Live Server**.
3. Unit test (butuh Node.js): `npm test`

## Teknologi

HTML, CSS, JavaScript (tanpa framework).