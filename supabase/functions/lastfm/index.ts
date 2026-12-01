// Cari album di Last.fm (album.search).
// Secret yang dibutuhkan: LASTFM_API_KEY.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Album = { url: string; title: string; artist: string; image_url: string | null }

// Cache jawaban di memori instance, supaya kata kunci yang sama tidak terus memanggil Last.fm.
const CACHE_MS = 60 * 60 * 1000
const cache = new Map<string, { at: number; albums: Album[] }>()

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

  // Hanya untuk user yang login, supaya fungsi ini tidak jadi proxy Last.fm terbuka.
  const jwt = request.headers.get('Authorization')?.replace(/^Bearer /, '')
  if (!jwt) return reply(401, { error: 'auth' })
  const { data: auth, error: authError } = await admin.auth.getUser(jwt)
  if (!auth.user) {
    console.error('auth', authError?.status, authError?.message)
    return reply(401, { error: 'auth' })
  }

  const body = await request.json().catch(() => null)
  const query = typeof body?.query === 'string' ? body.query.trim().toLowerCase() : ''
  if (query.length < 1 || query.length > 100) return reply(400, { error: 'query' })

  const hit = cache.get(query)
  if (hit && Date.now() - hit.at < CACHE_MS) return reply(200, { albums: hit.albums })

  const url = new URL('https://ws.audioscrobbler.com/2.0/')
  url.searchParams.set('method', 'album.search')
  url.searchParams.set('album', query)
  url.searchParams.set('limit', '20')
  url.searchParams.set('format', 'json')
  url.searchParams.set('api_key', Deno.env.get('LASTFM_API_KEY') ?? '')
  const response = await fetch(url, { headers: { 'User-Agent': 'Tastory' } })
  const data = await response.json().catch(() => null)
  const matches = data?.results?.albummatches?.album
  if (!response.ok || !Array.isArray(matches)) {
    // Jangan catat URL: di dalamnya ada API key.
    console.error('Last.fm', response.status, data?.error, data?.message)
    return reply(502, { error: 'lastfm' })
  }

  const albums: Album[] = matches.map(
    (album: { url: string; name: string; artist: string; image?: { '#text': string }[] }) => ({
      url: album.url,
      title: album.name,
      artist: album.artist,
      // Urutan gambar dari kecil ke besar; sering kosong.
      image_url: album.image?.at(-1)?.['#text'] || null,
    }),
  )
  // Hasil bisa memuat album yang sama dua kali.
  const unique = [...new Map(albums.map((album) => [album.url, album])).values()]

  if (cache.size >= 200) cache.clear()
  cache.set(query, { at: Date.now(), albums: unique })
  return reply(200, { albums: unique })
})
