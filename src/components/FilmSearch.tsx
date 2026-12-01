import { posterUrl } from '../lib/tmdb.ts'
import Poster from './Poster.tsx'
import SearchBox from './SearchBox.tsx'

export type Film = { tmdb_id: number; title: string; year: number | null; poster_path: string | null }

export default function FilmSearch({ onSelect }: { onSelect: (film: Film) => void }) {
  return (
    <SearchBox<Film>
      fn="tmdb-search"
      field="films"
      label="Judul film"
      emptyText="Film tidak ditemukan."
      itemKey={(film) => film.tmdb_id}
      onSelect={onSelect}
      renderItem={(film) => (
        <>
          <Poster src={posterUrl(film.poster_path, 92)} />
          <span className="min-w-0">
            {film.title} <span className="text-stone-400">{film.year}</span>
          </span>
        </>
      )}
    />
  )
}
