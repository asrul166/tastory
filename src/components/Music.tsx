import { useState } from 'react'
import { errorText, useLastfm, type RecentTrack, type TopItem } from '../lib/lastfm.ts'
import Poster from './Poster.tsx'

const periods = [
  ['7day', '7 hari'],
  ['1month', '1 bulan'],
  ['12month', '12 bulan'],
]

const time = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

function LastfmLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="underline">
      {children}
    </a>
  )
}

function Recent({ handle }: { handle: string }) {
  const result = useLastfm<{ tracks: RecentTrack[] }>({ method: 'user.getRecentTracks', handle })

  // Profil tanpa Last.fm: blok disembunyikan.
  if (result?.error === 'none') return null
  const tracks = result?.data?.tracks

  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">
        {tracks?.[0]?.now_playing ? 'Sedang diputar' : 'Terakhir diputar'}
      </h2>
      {!result && <p className="mt-3 text-stone-400">Memuat…</p>}
      {result?.error && <p className="mt-3 text-stone-400">{errorText[result.error]}</p>}
      {tracks?.length === 0 && <p className="mt-3 text-stone-400">Belum ada lagu yang diputar.</p>}
      <ul className="mt-3 space-y-2">
        {tracks?.map((track, i) => (
          <li key={i} className="flex items-center gap-3">
            <Poster src={track.image_url} square />
            <span className="min-w-0">
              <LastfmLink href={track.url}>{track.title}</LastfmLink>{' '}
              <span className="text-stone-400">{track.artist}</span>
              <span className="block text-sm text-stone-500">
                {track.now_playing
                  ? 'Sekarang'
                  : track.played_at && time.format(track.played_at * 1000)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Top(props: { handle: string; method: string; period: string; title: string }) {
  const result = useLastfm<{ items: TopItem[] }>({
    method: props.method,
    handle: props.handle,
    period: props.period,
  })
  const items = result?.data?.items

  return (
    <>
      <h3 className="mt-4 font-semibold">{props.title}</h3>
      {!result && <p className="mt-2 text-stone-400">Memuat…</p>}
      {result?.error && <p className="mt-2 text-stone-400">{errorText[result.error]}</p>}
      {items?.length === 0 && <p className="mt-2 text-stone-400">Belum ada data.</p>}
      <ol className="mt-2 list-inside list-decimal space-y-1">
        {items?.map((item) => (
          <li key={item.url}>
            <LastfmLink href={item.url}>{item.title}</LastfmLink>{' '}
            <span className="text-stone-400">{item.artist}</span>
            <span className="text-sm text-stone-500"> · {item.plays}×</span>
          </li>
        ))}
      </ol>
    </>
  )
}

// Blok musik satu profil. handle = username Tastory.
export default function Music({ handle }: { handle: string }) {
  const [period, setPeriod] = useState('7day')

  return (
    <>
      <Recent handle={handle} />
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Teratas</h2>
        <div className="mt-3 flex gap-2">
          {periods.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
              className="rounded border border-stone-700 px-3 py-2 aria-pressed:border-amber-400 aria-pressed:text-amber-400"
            >
              {label}
            </button>
          ))}
        </div>
        <Top handle={handle} method="user.getTopArtists" period={period} title="Artis" />
        <Top handle={handle} method="user.getTopTracks" period={period} title="Lagu" />
        <p className="mt-4 text-sm text-stone-400">
          Data musik dari <LastfmLink href="https://www.last.fm/">Last.fm</LastfmLink>.
        </p>
      </section>
    </>
  )
}
