# PLAN — Tastory

> Satu halaman yang menunjukkan seleramu: film yang ditonton dan musik yang diputar.
> Alamat profil: `domain.com/@username`, bisa dipasang di bio.
> Taruh file ini di root repo supaya Claude Code bisa baca konteksnya tiap sesi.

---

## 1. Ringkasan

Web app tempat orang membuat profil selera: **4 film favorit, 4 album favorit, diary film, dan musik
dari Last.fm**, lalu membagikannya sebagai link atau kartu Story.

**Untuk siapa:** anak muda yang suka pamer dan membandingkan selera film dan musik.

**Target:** versi 1 dalam 1–2 minggu. Kartu rekap tahunan sebaiknya tayang selagi musim rekap akhir tahun.

### Prinsip
- Profil bisa dilihat siapa saja **tanpa login**. Login hanya untuk mengisi profil sendiri.
- Profil kosong harus bisa jadi bagus dalam **2 menit**: pilih favorit, selesai.
- Tetap berguna tanpa Last.fm (mode film saja).
- **Non-komersial**: tanpa iklan dan fitur berbayar (syarat TMDB dan Last.fm).

### Bukan bagian versi 1
- Follow, feed, komentar, like
- Kecocokan selera
- Buku, game, serial TV
- Aplikasi native

---

## 2. Stack

| Bagian | Pilihan | Alasan |
|---|---|---|
| Frontend | Vite + React + TypeScript + Tailwind | Sudah dikuasai |
| Backend | Supabase (Postgres, Auth Google, Row Level Security, Edge Function) | Tanpa server sendiri |
| Data film | TMDB API | Pencarian, poster |
| Data musik | Last.fm API | Sedang diputar, teratas, cari album |
| Kartu Story | Canvas API | Tanpa library berat |
| Hosting | Vercel | Sudah biasa |

**Key TMDB dan Last.fm disimpan di Edge Function**, tidak di frontend. Edge Function juga menyimpan
cache jawaban supaya tidak kena batas pemakaian.

---

## 3. Aturan pemakaian data

Baca ulang syarat resminya sebelum mulai, karena bisa berubah:
- https://www.last.fm/api/tos
- https://developer.themoviedb.org/docs/faq
- https://themoviedb.org/api-terms-of-use (termasuk batas lama menyimpan cache)

Wajib:
- Halaman "Tentang" dan footer memuat logo TMDB dan kalimat
  *"This product uses the TMDB API but is not endorsed or certified by TMDB."*
- Data Last.fm diberi tautan balik ke Last.fm.
- API Letterboxd **tidak dipakai** (mereka menolak proyek pribadi). Riwayat lama masuk lewat
  unggahan CSV ekspor milik pengguna sendiri.

---

## 4. Database

| Tabel | Isi |
|---|---|
| `profiles` | `id` (= auth user), `username` unik, `display_name`, `bio`, `lastfm_username`, `theme`, `hidden`, `created_at` |
| `films` | cache: `tmdb_id`, `title`, `year`, `poster_path`, `fetched_at` |
| `diary_entries` | `user_id`, `tmdb_id`, `watched_on`, `rating` (0,5–5), `note` (maks 280), `rewatch` |
| `favorites` | `user_id`, `kind` (`film`/`album`), `position` (1–4), `ref_id`, `title`, `subtitle`, `image_url` |
| `reports` | `profile_id`, `reporter_id`, `reason`, `created_at` |

### Aturan
- RLS: semua orang boleh membaca profil yang tidak `hidden`; hanya pemilik yang boleh mengubah.
- `username`: 3–20 karakter, `a-z 0-9 _`, tidak peka huruf besar, ada daftar nama terlarang
  (`admin`, `api`, `tentang`, `login`, dan semacamnya).
- `films` hanya ditulis oleh Edge Function, bukan oleh client.
- `unique (user_id, kind, position)` di `favorites`.
- Teks pengguna selalu ditampilkan sebagai teks biasa, tanpa HTML.
- Hapus akun menghapus semua datanya.

---

## 5. Halaman

| Rute | Isi |
|---|---|
| `/` | Penjelasan singkat, contoh profil, tombol masuk |
| `/@username` | Profil publik |
| `/edit` | Atur favorit, Last.fm, tema |
| `/tambah` | Cari film, isi tanggal, bintang, catatan |
| `/tentang` | Kredit TMDB dan Last.fm, privasi, cara melapor |

### Susunan profil (mobile dulu)
1. Nama, username, bio
2. 4 film favorit
3. 4 album favorit
4. Sedang diputar / terakhir diputar
5. Diary film terbaru
6. Artis dan lagu teratas (7 hari / 1 bulan / 12 bulan)

Blok tanpa data **disembunyikan** di profil publik, dan jadi ajakan mengisi di profil sendiri.

### Last.fm
- Pengguna mengetik username; profil Last.fm harus publik.
- Method: `user.getRecentTracks`, `user.getTopArtists`, `user.getTopTracks`, `album.search`.
- Username diketik tidak membuktikan kepemilikan. Cukup untuk versi 1; kalau jadi masalah,
  tambahkan login Last.fm.
- Gambar bisa kosong: selalu sediakan pengganti.

---

## 6. Milestone

Satu sesi = satu task, `/clear` di antara task. Tiap task di-commit sendiri.

### Versi 1
| # | Task | Selesai jika |
|---|---|---|
| 1 | Scaffold + deploy kosong ke Vercel | Halaman awal tampil di URL publik |
| 2 | Skema database + RLS + login Google + pilih username | User A tidak bisa mengubah data user B (tes lewat `supabase-js`); username dobel ditolak |
| 3 | Edge Function TMDB (cari film) + halaman `/tambah` | Film masuk diary; key TMDB tidak ada di bundle |
| 4 | Favorit film dan album | Bisa pilih, ganti urutan, dan hapus 4 slot |
| 5 | Edge Function Last.fm + blok musik | Tampil untuk username valid; pesan jelas untuk username salah atau profil privat |
| 6 | Profil publik `/@username` + tema | Terbuka tanpa login, rapi di layar 360 px |
| 7 | Lapor profil, hapus akun, halaman `/tentang`, kredit | Profil `hidden` tidak bisa dibuka orang lain |
| 8 | Meta tag + gambar preview link | Link profil menampilkan preview di WhatsApp |

### Versi 2
- Kartu Story 1080×1920: favorit, rekap bulanan, rekap tahunan
- Impor `diary.csv` Letterboxd (cocokkan judul + tahun ke TMDB, tampilkan yang tidak ketemu)
- Kalender poster

### Versi 3
- Kecocokan selera antara dua profil (film sama + artis teratas sama)
- Follow teman

---

## 7. Tes sebelum dibagikan
- [ ] Daftar akun baru sampai profil terisi kurang dari 2 menit
- [ ] User lain tidak bisa mengubah diary atau favoritmu
- [ ] Tanpa Last.fm, profil tetap terlihat utuh
- [ ] TMDB atau Last.fm sedang gagal: profil tetap tampil, dengan pesan di blok yang gagal
- [ ] Judul panjang dan huruf non-Latin tidak merusak tata letak
- [ ] Poster bisa digambar ke canvas tanpa error CORS (**cek di awal**, sebelum mendesain kartu)
- [ ] Hapus akun benar-benar menghapus data

---

## 8. Risiko

| Risiko | Penanganan |
|---|---|
| Orang tidak punya Last.fm | Mode film saja; album favorit tetap bisa dipilih manual |
| Profil kosong terasa membosankan | Onboarding mulai dari 4 favorit |
| Catatan atau bio yang tidak pantas | Tombol lapor + sembunyikan manual |
| Batas pemakaian API | Cache di Edge Function |
| Nama "Tastory" bentrok (ada app restoran Swedia bernama sama) | Cek domain, media sosial, dan merek sebelum membeli domain |
