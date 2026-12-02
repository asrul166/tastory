import { useState } from 'react'
import {
  errorText,
  useLastfm,
  type LastfmError,
  type RecentTrack,
  type TopItem,
} from '../lib/lastfm.ts'

const periods = [
  ['7day', '7 hari'],
  ['1month', '1 bulan'],
  ['12month', '12 bulan'],
]

const time = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
const count = new Intl.NumberFormat('id-ID')

// handle = username Tastory. owner: pemilik profil melihat cara memperbaiki masalahnya.
type Props = { handle: string; owner: boolean }

// Pengunjung tidak bisa memperbaiki akun Last.fm orang lain, jadi bloknya disembunyikan.
// Begitu juga saat Last.fm menolak Tastory sama sekali: pesan untuk pemilik saja.
const unavailable = (error?: LastfmError) =>
  error === 'none' || error === 'not_found' || error === 'private' || error === 'unavailable'

const message = (error: LastfmError, owner: boolean) =>
  owner ? errorText[error] : 'Musik sedang tidak bisa dimuat.'

function Equalizer() {
  return (
    <span aria-hidden className="inline-flex h-3 items-end gap-0.5">
      {[0, -0.3, -0.6].map((delay) => (
        <span
          key={delay}
          className="eq h-3 w-[3px] rounded-sm bg-card-accent"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </span>
  )
}

// Kartu di bagian atas profil: lagu yang sedang atau terakhir diputar.
export function Recent({ handle, owner }: Props) {
  const result = useLastfm<{ tracks: RecentTrack[] }>({ method: 'user.getRecentTracks', handle })
  const track = result?.data?.tracks[0]

  if (!owner && (unavailable(result?.error) || result?.data?.tracks.length === 0)) return null

  // Alamat gambar datang dari Edge Function, bukan dari isian pengguna.
  const cover = track?.image_url

  return (
    <section
      aria-label="Musik terakhir"
      className="flex items-center gap-3.5 rounded-2xl bg-card p-3.5 text-card-ink"
    >
      {cover ? (
        <img src={cover} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
      ) : (
        <span aria-hidden className="size-14 shrink-0 rounded-lg bg-track" />
      )}
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-card-accent uppercase">
          {track?.now_playing ? (
            <>
              Sedang diputar <Equalizer />
            </>
          ) : (
            'Terakhir diputar'
          )}
        </p>
        {!result && <p className="text-card-muted">Memuat…</p>}
        {result?.error && (
          <p className="text-sm text-card-muted">
            {/* Penjelasan lengkapnya ada di blok "Paling sering diputar". */}
            {result.error === 'unavailable'
              ? 'Nonaktif sementara: Last.fm membatasi API-nya.'
              : message(result.error, owner)}
          </p>
        )}
        {result?.data?.tracks.length === 0 && (
          <p className="text-sm text-card-muted">Belum ada lagu yang diputar.</p>
        )}
        {track && (
          <>
            <p className="truncate font-semibold">{track.title}</p>
            <p className="truncate text-sm text-card-muted">
              {track.artist}
              {!track.now_playing && track.played_at && ` · ${time.format(track.played_at * 1000)}`}
            </p>
          </>
        )}
      </div>
      {track && (
        <a
          href={track.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Buka ${track.title} di Last.fm`}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-card-accent"
        >
          <svg
            aria-hidden
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 4h6v6M20 4 10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
        </a>
      )}
    </section>
  )
}

type TopResult = ReturnType<typeof useLastfm<{ items: TopItem[] }>>

const label = 'pb-1 text-xs font-semibold tracking-widest text-muted uppercase'
const rank = 'font-display w-5 shrink-0 font-bold text-accent'

function Status({ result, owner }: { result: TopResult; owner: boolean }) {
  if (!result) return <p className="border-t border-line py-2.5 text-muted">Memuat…</p>
  if (result.error)
    return <p className="border-t border-line py-2.5 text-muted">{message(result.error, owner)}</p>
  if (result.data.items.length === 0)
    return <p className="border-t border-line py-2.5 text-muted">Belum ada data.</p>
  return null
}

function Artists({ result, owner }: { result: TopResult; owner: boolean }) {
  const items = result?.data?.items.slice(0, 5)
  const top = items?.[0]?.plays || 1

  return (
    <div>
      <h3 className={label}>Artis</h3>
      <Status result={result} owner={owner} />
      <ol>
        {items?.map((item, i) => (
          <li key={item.url} className="border-t border-line py-2.5">
            <div className="flex items-baseline gap-3">
              <span className={rank}>{i + 1}</span>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 flex-1 truncate font-medium hover:underline"
              >
                {item.title}
              </a>
              <span className="shrink-0 text-sm text-muted">{count.format(item.plays)} putar</span>
            </div>
            <div aria-hidden className="mt-1.5 ml-8 h-1 rounded-sm bg-track">
              <div
                className="h-1 rounded-sm bg-accent"
                style={{ width: `${Math.max(4, Math.round((item.plays / top) * 100))}%` }}
              />
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Tracks({ result, owner }: { result: TopResult; owner: boolean }) {
  const items = result?.data?.items.slice(0, 5)

  return (
    <div>
      <h3 className={label}>Lagu</h3>
      <Status result={result} owner={owner} />
      <ol>
        {items?.map((item, i) => (
          <li key={item.url} className="flex items-center gap-3 border-t border-line py-2.5">
            <span className={rank}>{i + 1}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="truncate font-medium hover:underline"
              >
                {item.title}
              </a>
              <span className="truncate text-sm text-muted">{item.artist}</span>
            </span>
            <span className="shrink-0 text-sm text-muted">{count.format(item.plays)} putar</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function TopCharts({ handle, owner }: Props) {
  const [period, setPeriod] = useState('7day')
  const artists = useLastfm<{ items: TopItem[] }>({ method: 'user.getTopArtists', handle, period })
  const tracks = useLastfm<{ items: TopItem[] }>({ method: 'user.getTopTracks', handle, period })

  if (!owner && unavailable(artists?.error) && unavailable(tracks?.error)) return null

  const heading = (
    <h2 className="font-display text-xl font-bold tracking-tight">Paling sering diputar</h2>
  )

  // Last.fm menolak semua permintaan: satu pesan cukup, tanpa pilihan rentang waktu.
  if (artists?.error === 'unavailable' && tracks?.error === 'unavailable')
    return (
      <section className="min-w-0 flex-[1_1_18rem] space-y-4">
        {heading}
        <p className="text-muted">{errorText.unavailable}</p>
      </section>
    )

  return (
    <section className="min-w-0 flex-[1_1_18rem] space-y-4">
      {heading}
      <div role="group" aria-label="Rentang waktu" className="grid grid-cols-3 gap-1 rounded-full bg-track p-1">
        {periods.map(([value, text]) => (
          <button
            key={value}
            type="button"
            aria-pressed={period === value}
            onClick={() => setPeriod(value)}
            className="min-h-10 rounded-full text-sm font-semibold text-muted transition-colors aria-pressed:bg-ink aria-pressed:text-page motion-reduce:transition-none"
          >
            {text}
          </button>
        ))}
      </div>
      <Artists result={artists} owner={owner} />
      <Tracks result={tracks} owner={owner} />
      <a
        href="https://www.last.fm/"
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline"
      >
        Data musik dari Last.fm
      </a>
    </section>
  )
}
