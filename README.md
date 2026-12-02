# Tastory

Satu halaman yang menunjukkan selera film dan musikmu. Rencana lengkap ada di [PLAN.md](PLAN.md).

## Menjalankan

Butuh Node.js.

```bash
npm install
npm run dev      # server pengembangan
npm run lint
npm run build    # hasil di dist/
npm run preview  # coba hasil build
```

## Supabase

1. Salin `.env.example` ke `.env.local` dan isi. Isi dua variabel yang sama di Vercel, lalu deploy ulang.
2. Jalankan isi `supabase/migrations/20261201000000_init.sql` di SQL Editor Supabase (sekali saja).
3. Aktifkan provider Google di Authentication.
4. Isi secret `TMDB_TOKEN` (API Read Access Token dari TMDB) di Edge Functions, lalu deploy
   `supabase/functions/tmdb-search/index.ts` sebagai fungsi bernama `tmdb-search`.
5. Isi secret `LASTFM_API_KEY` (API key dari Last.fm), lalu deploy
   `supabase/functions/lastfm/index.ts` sebagai fungsi bernama `lastfm`. Matikan "Verify JWT"
   untuk fungsi ini: blok musik harus tampil bagi pengunjung tanpa login.
   Sejak 1 Desember 2026 Last.fm hanya melayani API key milik akun Pro. Tanpa itu blok musik
   tersembunyi bagi pengunjung, dan pemilik profil melihat penjelasannya.
6. Deploy `supabase/functions/album-search/index.ts` sebagai fungsi bernama `album-search`
   (pencarian album lewat Deezer, tanpa secret). Biarkan "Verify JWT" menyala, sama seperti
   `tmdb-search`: hanya user yang login yang boleh mencari.

Tes RLS (`npm run test:rls`) butuh "Allow anonymous sign-ins" aktif sementara di Authentication.
Sebelum tes, isi satu film agar bagian diary ikut diuji:

```sql
insert into films (tmdb_id, title) values (1, 'Tes') on conflict do nothing;
```

Matikan lagi sesudahnya, lalu hapus user tes lewat SQL Editor:

```sql
delete from auth.users where is_anonymous;
```
