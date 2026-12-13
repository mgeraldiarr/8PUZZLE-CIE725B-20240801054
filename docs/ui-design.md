# Desain UI 8 Puzzle Solver

## 1. Wireframe Desktop (lebar ≥ 640px)

```
┌──────────────────────────────────────────────────────────────┐
│  8 PUZZLE SOLVER                    BFS vs A* (Manhattan)    │
├────────────────────────────┬─────────────────────────────────┤
│                            │  ALGORITMA                      │
│    ┌─────┬─────┬─────┐     │  (•) A* Manhattan   ( ) BFS     │
│    │  1  │  2  │  3  │     │                                 │
│    ├─────┼─────┼─────┤     │  [ Solve ]  [ Acak ]  [ Reset ] │
│    │  4  │     │  6  │     │                                 │
│    ├─────┼─────┼─────┤     │  INPUT MANUAL                   │
│    │  7  │  5  │  8  │     │  [1,2,3,4,0,6,7,5,8] [Terapkan] │
│    └─────┴─────┴─────┘     │                                 │
│                            │  HASIL          BFS      A*     │
│  Langkah manual: 0         │  Langkah         2        2     │
│                            │  Node            5        3     │
│  [⏮] [◀] [▶ Play] [▶] [⏭]  │  Waktu (ms)    0.3      0.1     │
│  Langkah 0 / 2             │                                 │
│  Kecepatan  ──●────────    │  [ Bandingkan BFS vs A* ]       │
├────────────────────────────┴─────────────────────────────────┤
│  Status: Siap. Klik kotak di sebelah ruang kosong.           │
└──────────────────────────────────────────────────────────────┘
```

## 2. Wireframe Mobile (lebar < 640px)

Panel kanan pindah ke bawah papan:

```
┌──────────────────────┐
│  8 PUZZLE SOLVER     │
├──────────────────────┤
│  ┌────┬────┬────┐    │
│  │ 1  │ 2  │ 3  │    │
│  ├────┼────┼────┤    │
│  │ 4  │    │ 6  │    │
│  ├────┼────┼────┤    │
│  │ 7  │ 5  │ 8  │    │
│  └────┴────┴────┘    │
│ [⏮][◀][▶ Play][▶][⏭] │
├──────────────────────┤
│ (•) A*   ( ) BFS     │
│ [Solve][Acak][Reset] │
│ Input manual ...     │
│ Tabel hasil ...      │
├──────────────────────┤
│ Status: ...          │
└──────────────────────┘
```

## 3. Komponen

| Komponen | Fungsi |
|---|---|
| Papan 3x3 | Menampilkan state; klik kotak di sebelah ruang kosong untuk menggeser |
| Pilihan algoritma | Radio button: A* Manhattan (default) atau BFS |
| Tombol Solve | Menjalankan algoritma terpilih di Web Worker |
| Tombol Acak | Membuat puzzle acak yang pasti solvable |
| Tombol Reset | Mengembalikan papan ke goal state |
| Input manual | Mengetik susunan sendiri, divalidasi sebelum dipakai |
| Tabel hasil | Langkah, node diperiksa, dan waktu untuk BFS dan A* berdampingan |
| Tombol Bandingkan | Menjalankan BFS dan A* pada puzzle yang sama, mengisi kedua kolom |
| Kontrol animasi | Awal, mundur, play/pause, maju, akhir, dan slider kecepatan |
| Bar status | Pesan untuk pengguna (dibacakan screen reader lewat `aria-live`) |

## 4. Warna dan Tipografi

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--bg` | `#F5F1E8` | Latar halaman |
| `--surface` | `#FFFFFF` | Panel |
| `--tile` | `#1E3A5F` | Kotak angka |
| `--tile-correct` | `#2E7D5B` | Kotak yang sudah di posisi goal |
| `--empty` | `#E5DED0` | Ruang kosong |
| `--accent` | `#E07A2F` | Tombol utama (Solve) |
| `--text` | `#1F2933` | Teks utama |
| `--muted` | `#6B7280` | Teks keterangan |
| `--error` | `#C0392B` | Pesan error |

- Font: `system-ui, "Segoe UI", sans-serif`
- Angka pada kotak: 32px, tebal (700), putih
- Ukuran kotak: 96px (desktop), 80px (mobile); jarak antar-kotak 8px; sudut 12px
- Kotak yang sudah di posisi benar berwarna hijau, sehingga progres terlihat sekilas

## 5. State Tampilan

| State | Papan | Tombol | Status |
|---|---|---|---|
| Siap | Bisa diklik | Semua aktif | "Siap. Klik kotak di sebelah ruang kosong." |
| Mencari | Terkunci | Solve/Acak/Reset nonaktif | "Mencari solusi dengan A*..." + spinner |
| Solusi ditemukan | Terkunci saat animasi | Kontrol animasi aktif | "Solusi ditemukan: 20 langkah." |
| Tidak solvable | Bisa diklik | Solve nonaktif | "Puzzle ini tidak bisa diselesaikan (inversion ganjil)." (merah) |
| Selesai | Semua kotak hijau | Semua aktif | "Puzzle selesai!" |

## 6. Aturan Interaksi

1. Klik kotak yang **bersebelahan** dengan ruang kosong akan menggesernya (animasi 150ms). Kotak lain tidak bereaksi.
2. Setiap geser manual menambah "Langkah manual".
3. **Acak** dan **Reset** menghapus tabel hasil dan animasi.
4. **Input manual** menerima 9 angka 0–8 tanpa duplikat. Jika salah format atau tidak solvable, tampilkan error dan jangan ubah papan.
5. Selama **Mencari**, semua tombol yang mengubah papan dinonaktifkan agar hasil tidak kacau.
6. Animasi solusi: kecepatan default 300ms per langkah, slider 100–1000ms.
7. Keyboard (opsional): tombol panah menggeser kotak ke ruang kosong.

## 7. Aksesibilitas

- Setiap kotak adalah `<button>` dengan label, misalnya `aria-label="Kotak 5"`.
- Bar status memakai `aria-live="polite"`.
- Kontras teks putih di atas `--tile` dan `--tile-correct` memenuhi WCAG AA.
- Tombol bisa diakses dengan Tab dan Enter.