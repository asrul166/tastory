import Poster from './Poster.tsx'
import SearchBox from './SearchBox.tsx'

export type Album = { url: string; title: string; artist: string; image_url: string | null }

export default function AlbumSearch({ onSelect }: { onSelect: (album: Album) => void }) {
  return (
    <SearchBox<Album>
      fn="lastfm"
      field="albums"
      extra={{ method: 'album.search' }}
      label="Judul album"
      emptyText="Album tidak ditemukan."
      itemKey={(album) => album.url}
      onSelect={onSelect}
      renderItem={(album) => (
        <>
          <Poster src={album.image_url} square />
          <span className="min-w-0">
            {album.title} <span className="text-stone-400">{album.artist}</span>
          </span>
        </>
      )}
    />
  )
}
