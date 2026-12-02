import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase.ts'
import { posterUrl } from '../lib/tmdb.ts'

type Entry = {
  id: number
  watched_on: string
  rating: number | null
  note: string | null
  rewatch: boolean
  films: { title: string; year: number | null; poster_path: string | null } | null
}

// watched_on hanya tanggal, jadi dibaca dan ditulis sama-sama dalam UTC.
const date = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' })
const number = new Intl.NumberFormat('id-ID')

const stars = (rating: number) => '★'.repeat(Math.floor(rating)) + (rating % 1 ? '½' : '')

export default function ProfileDiary({ userId, owner }: { userId: string; owner: boolean }) {
  const [entries, setEntries] = useState<Entry[]>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    supabase
      .from('diary_entries')
      .select('id, watched_on, rating, note, rewatch, films(title, year, poster_path)')
      .eq('user_id', userId)
      .order('watched_on', { ascending: false })
      .order('id', { ascending: false })
      .limit(10)
      // Tanpa tipe skema, supabase-js mengira films berupa array. Ini relasi banyak-ke-satu.
      .overrideTypes<Entry[], { merge: false }>()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setFailed(true)
        else setEntries(data)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  if (entries?.length === 0 && !owner) return null

  return (
    <section className="min-w-0 flex-[1_1_24rem]">
      <h2 className="font-display mb-3.5 text-xl font-bold tracking-tight">Diary</h2>
      {failed && <p className="text-muted">Diary sedang tidak bisa dimuat.</p>}
      {!entries && !failed && <p className="text-muted">Memuat…</p>}
      {entries?.length === 0 && (
        <p>
          <Link to="/tambah" className="font-medium text-accent underline">
            Catat film pertamamu
          </Link>
        </p>
      )}
      <ul>
        {entries?.map((entry) => {
          const poster = posterUrl(entry.films?.poster_path ?? null, 92)
          return (
            <li key={entry.id} className="flex gap-3.5 border-t border-line py-3.5">
              {poster ? (
                <img src={poster} alt="" className="h-16.5 w-11 shrink-0 rounded object-cover" />
              ) : (
                <span aria-hidden className="h-16.5 w-11 shrink-0 rounded bg-track" />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="font-semibold">
                    {entry.films?.title}{' '}
                    <span className="text-sm font-normal text-muted">{entry.films?.year}</span>
                  </p>
                  <p className="text-sm text-muted">{date.format(new Date(entry.watched_on))}</p>
                </div>
                {(entry.rating !== null || entry.rewatch) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.rating !== null && (
                      <span
                        role="img"
                        aria-label={`Nilai ${number.format(entry.rating)} dari 5`}
                        className="text-sm tracking-wider text-accent"
                      >
                        {stars(entry.rating)}
                      </span>
                    )}
                    {entry.rewatch && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs font-semibold text-accent">
                        <svg
                          aria-hidden
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5" />
                        </svg>
                        Nonton ulang
                      </span>
                    )}
                  </div>
                )}
                {entry.note && (
                  <p className="text-sm leading-relaxed whitespace-pre-line text-muted">{entry.note}</p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
