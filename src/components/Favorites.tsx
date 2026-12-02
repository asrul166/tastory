import { useEffect, useState } from 'react'
import { albumLink } from '../lib/safeImage.ts'
import { supabase } from '../lib/supabase.ts'
import { posterUrl } from '../lib/tmdb.ts'
import AlbumSearch from './AlbumSearch.tsx'
import FilmSearch from './FilmSearch.tsx'
import Poster from './Poster.tsx'

type Kind = 'film' | 'album'
type Favorite = {
  ref_id: string // film: tmdb_id, album: alamat halaman Deezer (album lama: Last.fm)
  title: string
  subtitle: string | null
  image_url: string | null
}

const SLOTS = 4
const button = 'rounded border border-stone-700 px-3 py-2 disabled:opacity-30'

export default function Favorites({ userId, kind }: { userId: string; kind: Kind }) {
  // Posisi = urutan di array + 1, selalu rapat.
  const [items, setItems] = useState<Favorite[]>()
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Naikkan untuk memuat ulang dari database.
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    supabase
      .from('favorites')
      .select('ref_id, title, subtitle, image_url')
      .eq('user_id', userId)
      .eq('kind', kind)
      .order('position')
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setError('Gagal memuat favorit. Muat ulang halaman.')
        else setItems(data)
      })
    return () => {
      cancelled = true
    }
  }, [userId, kind, attempt])

  async function save(next: Favorite[]) {
    if (!supabase) return
    setSaving(true)
    setError('')
    // Satu upsert per posisi: menukar urutan tidak menabrak unique (user_id, kind, position).
    let failed = false
    if (next.length > 0) {
      const rows = next.map((item, i) => ({ ...item, user_id: userId, kind, position: i + 1 }))
      const { error } = await supabase
        .from('favorites')
        .upsert(rows, { onConflict: 'user_id,kind,position' })
      failed = !!error
    }
    if (!failed) {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('kind', kind)
        .gt('position', next.length)
      failed = !!error
    }
    if (failed) {
      // Tampilkan lagi isi database yang sebenarnya.
      setAttempt((n) => n + 1)
      setError('Gagal menyimpan. Coba lagi.')
    } else setItems(next)
    setSaving(false)
  }

  function add(item: Favorite) {
    if (!items) return
    setAdding(false)
    if (items.some((other) => other.ref_id === item.ref_id)) {
      setError(`“${item.title}” sudah dipilih.`)
    } else save([...items, item])
  }

  function move(from: number, to: number) {
    if (!items) return
    const next = [...items]
    ;[next[from], next[to]] = [next[to], next[from]]
    save(next)
  }

  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">{kind === 'film' ? 'Film' : 'Album'} favorit</h2>
      {kind === 'album' && (
        <p className="mt-1 text-sm text-stone-400">
          Pencarian album memakai data{' '}
          <a href="https://www.deezer.com/" target="_blank" rel="noreferrer" className="underline">
            Deezer
          </a>
          .
        </p>
      )}
      {error && <p className="mt-2 text-red-400">{error}</p>}
      {!items ? (
        !error && <p className="mt-3 text-stone-400">Memuat…</p>
      ) : (
        <>
          <ol className="mt-3 space-y-2">
            {items.map((item, i) => (
              <li key={item.ref_id} className="flex items-center gap-2">
                <Poster src={item.image_url} square={kind === 'album'} />
                <span className="min-w-0 flex-1">
                  {/* Film: ref_id berupa angka, jadi tidak pernah lolos albumLink. */}
                  {albumLink(item.ref_id) ? (
                    <a href={item.ref_id} target="_blank" rel="noreferrer" className="underline">
                      {item.title}
                    </a>
                  ) : (
                    item.title
                  )}{' '}
                  <span className="text-stone-400">{item.subtitle}</span>
                </span>
                <button
                  type="button"
                  disabled={saving || i === 0}
                  onClick={() => move(i, i - 1)}
                  aria-label={`Naikkan ${item.title}`}
                  className={button}
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={saving || i === items.length - 1}
                  onClick={() => move(i, i + 1)}
                  aria-label={`Turunkan ${item.title}`}
                  className={button}
                >
                  ↓
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => save(items.filter((_, other) => other !== i))}
                  aria-label={`Hapus ${item.title}`}
                  className={button}
                >
                  ✕
                </button>
              </li>
            ))}
          </ol>
          {items.length < SLOTS && (
            <button
              type="button"
              disabled={saving}
              onClick={() => setAdding(!adding)}
              className="mt-3 underline disabled:opacity-50"
            >
              {adding ? 'Batal' : `Tambah ${kind} (${items.length}/${SLOTS})`}
            </button>
          )}
          {adding &&
            items.length < SLOTS &&
            (kind === 'film' ? (
              <FilmSearch
                onSelect={(film) =>
                  add({
                    ref_id: String(film.tmdb_id),
                    title: film.title,
                    subtitle: film.year ? String(film.year) : null,
                    image_url: posterUrl(film.poster_path, 342),
                  })
                }
              />
            ) : (
              <AlbumSearch
                onSelect={(album) =>
                  add({
                    ref_id: album.url,
                    title: album.title,
                    subtitle: album.artist,
                    image_url: album.image_url,
                  })
                }
              />
            ))}
        </>
      )}
    </section>
  )
}
