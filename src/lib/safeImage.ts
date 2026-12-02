// favorites.image_url diisi client. Gambar dari server lain bisa dipakai melacak pengunjung.
const hosts = [
  'https://image.tmdb.org/',
  'https://cdn-images.dzcdn.net/',
  'https://e-cdns-images.dzcdn.net/',
  // Album favorit lama, dari sebelum pencarian album pindah ke Deezer.
  'https://lastfm-img.freetls.fastly.net/',
  'https://lastfm.freetls.fastly.net/',
]

export function safeImage(url: string | null) {
  return url && hosts.some((host) => url.startsWith(host)) ? url : null
}

// favorites.ref_id album juga diisi client: hanya halaman Deezer atau Last.fm yang jadi tautan.
const albumSites = ['https://www.deezer.com/', 'https://www.last.fm/']

export function albumLink(url: string) {
  return albumSites.some((site) => url.startsWith(site)) ? url : null
}

// Sumber data album untuk atribusi: Last.fm hanya disebut kalau masih ada album lama darinya.
export function albumSources(urls: string[]) {
  return [
    { name: 'Deezer', href: 'https://www.deezer.com/', prefix: albumSites[0] },
    { name: 'Last.fm', href: 'https://www.last.fm/', prefix: albumSites[1] },
  ].filter((source) => urls.some((url) => url.startsWith(source.prefix)))
}
