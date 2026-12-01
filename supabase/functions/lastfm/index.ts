// Data Last.fm: cari album, lagu terakhir diputar, artis dan lagu teratas.
// Secret yang dibutuhkan: LASTFM_API_KEY.
// "Verify JWT" harus MATI: pengunjung tanpa login juga memanggil fungsi ini.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const PERIODS = ['7day', '1month', '12month']
const MINUTE = 60 * 1000

// Cache jawaban di memori instance, supaya permintaan yang sama tidak terus memanggil Last.fm.
const cache = new Map<string, { until: number; status: number; body: unknown }>()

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

async function userId(request: Request) {
  const jwt = request.headers.get('Authorization')?.replace(/^Bearer /, '')
  if (!jwt) return null
  const { data, error } = await admin!.auth.getUser(jwt)
  // Pengunjung mengirim publishable key, bukan JWT user: itu bukan kesalahan.
  if (!data.user && jwt.startsWith('ey')) console.error('auth', error?.status, error?.message)
  return data.user?.id ?? null
}

type Raw = {
  name: string
  url: string
  playcount?: string
  artist?: string | { name?: string; '#text'?: string }
  image?: { '#text': string }[]
  date?: { uts: string }
  '@attr'?: { nowplaying?: string }
}

// Daftar berisi satu item bisa datang sebagai objek, bukan array.
const list = (value: unknown) => [value ?? []].flat() as Raw[]

// Urutan gambar dari kecil ke besar; sering kosong atau berupa gambar bintang bawaan.
function image(item: Raw) {
  const url = item.image?.at(-1)?.['#text']
  return url && !url.includes('2a96cbd8b46e442fc41c2b86b821562f') ? url : null
}

const artistName = (artist: Raw['artist']) =>
  typeof artist === 'string' ? artist : (artist?.name ?? artist?.['#text'] ?? '')

// Satu permintaan ke Last.fm, disaring dan disimpan di cache.
async function lastfm(
  params: Record<string, string>,
  ttl: number,
  pick: (data: any) => unknown,
): Promise<Response> {
  const key = JSON.stringify(params)
  const hit = cache.get(key)
  if (hit && Date.now() < hit.until) return reply(hit.status, hit.body)

  const url = new URL('https://ws.audioscrobbler.com/2.0/')
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value)
  url.searchParams.set('format', 'json')
  url.searchParams.set('api_key', Deno.env.get('LASTFM_API_KEY') ?? '')
  const response = await fetch(url, { headers: { 'User-Agent': 'Tastory' } }).catch(() => null)
  const data = await response?.json().catch(() => null)

  let status = 200
  let body: unknown
  // 6: user tidak ada. 17: pemilik menyembunyikan lagu yang diputar.
  if (data?.error === 6 && params.user) [status, body] = [404, { error: 'not_found' }]
  else if (data?.error === 17) [status, body] = [403, { error: 'private' }]
  else {
    body = response?.ok && data && !data.error ? pick(data) : null
    if (!body) {
      // Jangan catat URL: di dalamnya ada API key.
      console.error('Last.fm', response?.status, data?.error, data?.message)
      return reply(502, { error: 'lastfm' })
    }
  }

  if (cache.size >= 500) cache.clear()
  // Kesalahan disimpan sebentar saja, supaya perbaikan di Last.fm cepat terlihat.
  cache.set(key, { until: Date.now() + (status === 200 ? ttl : MINUTE), status, body })
  return reply(status, body)
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (request.method !== 'POST') return reply(405, { error: 'method' })
  if (!admin) {
    console.error('Secret key Supabase tidak ditemukan')
    return reply(500, { error: 'config' })
  }

  const body = await request.json().catch(() => null)
  // Tanpa method berarti album.search: frontend lama hanya mengirim query.
  const method = body?.method ?? 'album.search'

  if (method === 'album.search') {
    // Hanya untuk user yang login.
    if (!(await userId(request))) return reply(401, { error: 'auth' })
    const query = typeof body?.query === 'string' ? body.query.trim().toLowerCase() : ''
    if (query.length < 1 || query.length > 100) return reply(400, { error: 'query' })
    return lastfm({ method, album: query, limit: '20' }, 60 * MINUTE, (data) => {
      const matches = data.results?.albummatches?.album
      if (!matches) return null
      const albums = list(matches).map((album) => ({
        url: album.url,
        title: album.name,
        artist: artistName(album.artist),
        image_url: image(album),
      }))
      // Hasil bisa memuat album yang sama dua kali.
      return { albums: [...new Map(albums.map((album) => [album.url, album])).values()] }
    })
  }

  const recent = method === 'user.getRecentTracks'
  const topArtists = method === 'user.getTopArtists'
  if (!recent && !topArtists && method !== 'user.getTopTracks') {
    return reply(400, { error: 'method' })
  }
  const period = body?.period ?? '7day'
  if (!recent && !PERIODS.includes(period)) return reply(400, { error: 'period' })

  // Dua cara menyebut akun Last.fm:
  // handle = username Tastory, boleh siapa saja;
  // user = username Last.fm langsung, hanya untuk user login (cek sebelum disimpan).
  // Dengan begitu fungsi ini tidak jadi proxy Last.fm terbuka.
  let user: unknown = body?.user
  if (typeof body?.handle === 'string') {
    const { data: profile, error } = await admin
      .from('profiles')
      .select('id, lastfm_username, hidden')
      .eq('username', body.handle.toLowerCase())
      .maybeSingle()
    if (error) {
      console.error('profiles', error.message)
      return reply(500, { error: 'db' })
    }
    // Client admin melewati RLS, jadi "hidden" dicek di sini.
    const visible = profile && (!profile.hidden || (await userId(request)) === profile.id)
    if (!visible || !profile.lastfm_username) return reply(404, { error: 'none' })
    user = profile.lastfm_username
  } else if (!(await userId(request))) {
    return reply(401, { error: 'auth' })
  }
  if (typeof user !== 'string' || !/^[a-z0-9_-]{2,30}$/i.test(user)) {
    return reply(404, { error: 'not_found' })
  }

  const params = { method, user: user.toLowerCase() }
  if (recent) {
    return lastfm({ ...params, limit: '5' }, MINUTE, (data) => {
      if (!data.recenttracks) return null
      // Saat ada lagu yang sedang diputar, jawaban berisi satu item tambahan.
      const tracks = list(data.recenttracks.track).slice(0, 5)
      return {
        tracks: tracks.map((track) => ({
          url: track.url,
          title: track.name,
          artist: artistName(track.artist),
          image_url: image(track),
          now_playing: track['@attr']?.nowplaying === 'true',
          played_at: track.date ? Number(track.date.uts) : null,
        })),
      }
    })
  }
  return lastfm({ ...params, period, limit: '5' }, 60 * MINUTE, (data) => {
    const found = topArtists ? data.topartists : data.toptracks
    if (!found) return null
    return {
      items: list(topArtists ? found.artist : found.track).map((item) => ({
        url: item.url,
        title: item.name,
        artist: topArtists ? null : artistName(item.artist),
        plays: Number(item.playcount),
      })),
    }
  })
})
