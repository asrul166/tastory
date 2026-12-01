// Cari film di TMDB, lalu simpan hasilnya ke tabel films.
// Secret yang dibutuhkan: TMDB_TOKEN (API Read Access Token).
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Film = { tmdb_id: number; title: string; year: number | null; poster_path: string | null }

// Cache jawaban di memori instance, supaya kata kunci yang sama tidak terus memanggil TMDB.
const CACHE_MS = 60 * 60 * 1000
const cache = new Map<string, { at: number; films: Film[] }>()

// Key baru (JSON per nama) kalau ada, kalau tidak pakai service_role lama.
const secretKey: string | undefined =
  JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default ??
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
// Jangan gagal saat modul dimuat: preflight CORS harus tetap terjawab.
const admin = secretKey
  ? createClient(Deno.env.get('SUPABASE_URL')!, secretKey, { auth: { persistSession: false } })
  : null

function reply(status: number, body: unknown) {
  return Response.json(body, { status, headers: cors })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (request.method !== 'POST') return reply(405, { error: 'method' })
  if (!admin) {
    console.error('Secret key Supabase tidak ditemukan')
    return reply(500, { error: 'config' })
  }

  // Hanya untuk user yang login, supaya fungsi ini tidak jadi proxy TMDB terbuka.
  const jwt = request.headers.get('Authorization')?.replace(/^Bearer /, '')
  if (!jwt) return reply(401, { error: 'auth', reason: 'tanpa token' })
  const { data: auth, error: authError } = await admin.auth.getUser(jwt)
  if (!auth.user) {
    // Alasannya saja, tanpa token atau key.
    console.error('auth', authError?.status, authError?.message)
    return reply(401, { error: 'auth', reason: authError?.message })
  }

  const body = await request.json().catch(() => null)
  const query = typeof body?.query === 'string' ? body.query.trim().toLowerCase() : ''
  if (query.length < 1 || query.length > 100) return reply(400, { error: 'query' })

  const hit = cache.get(query)
  if (hit && Date.now() - hit.at < CACHE_MS) return reply(200, { films: hit.films })

  const url = new URL('https://api.themoviedb.org/3/search/movie')
  url.searchParams.set('query', query)
  url.searchParams.set('include_adult', 'false')
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${Deno.env.get('TMDB_TOKEN')}` },
  })
  if (!response.ok) {
    console.error('TMDB', response.status)
    return reply(502, { error: 'tmdb' })
  }

  const { results } = await response.json()
  const films: Film[] = results.map(
    (movie: { id: number; title: string; release_date?: string; poster_path: string | null }) => ({
      tmdb_id: movie.id,
      title: movie.title,
      year: Number(movie.release_date?.slice(0, 4)) || null,
      poster_path: movie.poster_path,
    }),
  )

  if (films.length > 0) {
    // Harus tersimpan dulu: diary_entries.tmdb_id merujuk ke films.
    const fetched_at = new Date().toISOString()
    const { error } = await admin.from('films').upsert(films.map((film) => ({ ...film, fetched_at })))
    if (error) {
      console.error('films', error.message)
      return reply(500, { error: 'db' })
    }
  }

  if (cache.size >= 200) cache.clear()
  cache.set(query, { at: Date.now(), films })
  return reply(200, { films })
})
