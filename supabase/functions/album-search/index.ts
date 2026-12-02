// Cari album di Deezer. Tidak butuh secret: API pencarian Deezer terbuka tanpa key.
// Dipindah dari Last.fm karena sejak 1 Desember 2026 API Last.fm hanya untuk pemilik key Pro.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type Album = { url: string; title: string; artist: string; image_url: string | null }

// Cache jawaban di memori instance, supaya kata kunci yang sama tidak terus memanggil Deezer.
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

type Raw = {
  title: string
  link: string
  md5_image?: string
  cover_big?: string
  artist?: { name?: string }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (request.method !== 'POST') return reply(405, { error: 'method' })
  if (!admin) {
    console.error('Secret key Supabase tidak ditemukan')
    return reply(500, { error: 'config' })
  }

  // Hanya untuk user yang login, supaya fungsi ini tidak jadi proxy Deezer terbuka.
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

  const url = new URL('https://api.deezer.com/search/album')
  url.searchParams.set('q', query)
  url.searchParams.set('limit', '25')
  const response = await fetch(url).catch(() => null)
  const data = await response?.json().catch(() => null)
  // Deezer menjawab 200 juga saat gagal, dengan isi { error: { type, message, code } }.
  if (!response?.ok || !Array.isArray(data?.data)) {
    console.error('Deezer', response?.status, data?.error?.code, data?.error?.message)
    return reply(502, { error: 'deezer' })
  }

  const albums = new Map<string, Album>()
  for (const album of data.data as Raw[]) {
    if (!album.link?.startsWith('https://www.deezer.com/')) continue
    const artist = album.artist?.name ?? ''
    // Edisi lain dari album yang sama (remaster, deluxe dengan judul sama) cukup tampil sekali.
    const key = `${album.title.toLowerCase()}\n${artist.toLowerCase()}`
    if (albums.has(key)) continue
    albums.set(key, {
      url: album.link,
      title: album.title,
      artist,
      // Tanpa sampul, md5_image kosong dan cover_big menunjuk gambar yang tidak ada.
      image_url: album.md5_image ? (album.cover_big ?? null) : null,
    })
  }
  const result = [...albums.values()].slice(0, 20)

  if (cache.size >= 200) cache.clear()
  cache.set(query, { at: Date.now(), albums: result })
  return reply(200, { albums: result })
})
