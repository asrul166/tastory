import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { albumLink, albumSources, safeImage } from '../lib/safeImage.ts'
import { supabase } from '../lib/supabase.ts'

type Favorite = {
  kind: 'film' | 'album'
  ref_id: string
  title: string
  subtitle: string | null
  image_url: string | null
}

const heading = 'font-display text-xl font-bold tracking-tight'

// Film favorit duduk di perbatasan band dan isi halaman, seperti rak.
const shelf = 'bg-[linear-gradient(to_bottom,var(--color-band)_55%,var(--color-page)_55%)]'

export default function ProfileFavorites({ userId, owner }: { userId: string; owner: boolean }) {
  const [items, setItems] = useState<Favorite[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    supabase
      .from('favorites')
      .select('kind, ref_id, title, subtitle, image_url')
      .eq('user_id', userId)
      .order('position')
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setFailed(true)
        else setItems(data)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  if (failed || !items)
    return (
      <div className="bg-band text-band-muted">
        <p className="wrap pb-10">{failed ? 'Favorit sedang tidak bisa dimuat.' : 'Memuat…'}</p>
      </div>
    )

  const films = items.filter((item) => item.kind === 'film')
  const albums = items.filter((item) => item.kind === 'album')

  return (
    <>
      {films.length > 0 ? (
        <section className={shelf}>
          <div className="wrap">
            <h2 className={`${heading} mb-3.5 text-band-ink`}>Film favorit</h2>
            <Grid kind="film" items={films} />
          </div>
        </section>
      ) : (
        owner && (
          <section className="bg-band text-band-ink">
            <div className="wrap pb-10">
              <h2 className={heading}>Film favorit</h2>
              <Empty kind="film" />
            </div>
          </section>
        )
      )}

      {(albums.length > 0 || owner) && (
        <section className="wrap pt-10">
          <h2 className={`${heading} mb-3.5`}>Album favorit</h2>
          {albums.length > 0 ? (
            <>
              <Grid kind="album" items={albums} />
              <p className="mt-2 text-sm text-muted">
                Data album dari{' '}
                {albumSources(albums.map((album) => album.ref_id)).map((source, i) => (
                  <Fragment key={source.name}>
                    {i > 0 && ' dan '}
                    <a href={source.href} target="_blank" rel="noreferrer" className="underline">
                      {source.name}
                    </a>
                  </Fragment>
                ))}
                .
              </p>
            </>
          ) : (
            <Empty kind="album" />
          )}
        </section>
      )}
    </>
  )
}

// Ajakan mengisi, hanya untuk pemilik. Pengunjung tidak melihat blok kosong.
function Empty({ kind }: { kind: Favorite['kind'] }) {
  return (
    <>
      <p className="mt-1.5 mb-3.5 text-sm opacity-80">
        Bagian ini tidak tampil untuk pengunjung sampai terisi.
      </p>
      <ol className="grid grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((n) => (
          <li key={n}>
            <Link
              to="/edit"
              aria-label={`Pilih ${kind} favorit ke-${n}`}
              className={`${kind === 'album' ? 'aspect-square' : 'aspect-2/3'} flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-current text-sm font-semibold opacity-80`}
            >
              <svg
                aria-hidden
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Pilih
            </Link>
          </li>
        ))}
      </ol>
    </>
  )
}

function Grid({ kind, items }: { kind: Favorite['kind']; items: Favorite[] }) {
  const shape = `${kind === 'album' ? 'aspect-square' : 'aspect-2/3'} block w-full rounded-lg`

  return (
    <ol className="grid grid-cols-4 gap-3">
      {items.map((item) => {
        const src = safeImage(item.image_url)
        const card = (
          <>
            {src ? (
              <img
                src={src}
                alt=""
                className={`${shape} object-cover ${kind === 'film' ? 'shadow-lg shadow-black/20' : ''}`}
              />
            ) : (
              // Tanpa gambar: judulnya ditulis di dalam kotak.
              <span
                aria-hidden
                className={`${shape} font-display flex items-end bg-track p-2 text-sm leading-tight font-bold text-ink wrap-anywhere`}
              >
                {item.title}
              </span>
            )}
            <span className="mt-2 line-clamp-2 text-sm font-medium">{item.title}</span>
            <span className="line-clamp-1 text-xs text-muted">{item.subtitle}</span>
          </>
        )
        const link = kind === 'album' ? albumLink(item.ref_id) : null
        return (
          <li key={item.ref_id} className="min-w-0">
            {link ? (
              <a href={link} target="_blank" rel="noreferrer" className="block">
                {card}
              </a>
            ) : (
              card
            )}
          </li>
        )
      })}
    </ol>
  )
}
