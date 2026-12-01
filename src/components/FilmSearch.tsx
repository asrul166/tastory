import { useState, type SubmitEvent } from 'react'
import { supabase } from '../lib/supabase.ts'
import Poster from './Poster.tsx'

export type Film = { tmdb_id: number; title: string; year: number | null; poster_path: string | null }

export default function FilmSearch({ onSelect }: { onSelect: (film: Film) => void }) {
  const [query, setQuery] = useState('')
  const [films, setFilms] = useState<Film[]>()
  const [error, setError] = useState('')
  const [searching, setSearching] = useState(false)

  async function search(event: SubmitEvent) {
    event.preventDefault()
    if (!supabase || !query.trim()) return
    setSearching(true)
    setError('')
    const { data, error } = await supabase.functions.invoke<{ films: Film[] }>('tmdb-search', {
      body: { query },
    })
    setSearching(false)
    setFilms(data?.films)
    if (!error) return
    if (error.context instanceof Response && error.context.status === 401) {
      setError('Sesi loginmu berakhir. Buka beranda, klik Keluar, lalu masuk lagi.')
    } else setError('Pencarian gagal. Coba lagi.')
  }

  return (
    <>
      <form onSubmit={search} className="mt-4 flex gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={100}
          aria-label="Judul film"
          placeholder="Judul film"
          className="min-w-0 flex-1 rounded-lg border border-stone-700 bg-stone-900 px-4 py-3"
        />
        <button
          type="submit"
          disabled={searching}
          className="rounded-lg bg-amber-400 px-4 py-3 font-semibold text-stone-950 disabled:opacity-50"
        >
          {searching ? 'Mencari…' : 'Cari'}
        </button>
      </form>
      {error && <p className="mt-2 text-red-400">{error}</p>}
      {films?.length === 0 && <p className="mt-4 text-stone-400">Film tidak ditemukan.</p>}
      <ul className="mt-4 space-y-2">
        {films?.map((film) => (
          <li key={film.tmdb_id}>
            <button
              type="button"
              onClick={() => onSelect(film)}
              className="flex w-full items-center gap-3 rounded-lg p-1 text-left hover:bg-stone-900"
            >
              <Poster path={film.poster_path} />
              <span className="min-w-0">
                {film.title} <span className="text-stone-400">{film.year}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
