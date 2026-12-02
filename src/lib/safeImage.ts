// favorites.image_url diisi client. Gambar dari server lain bisa dipakai melacak pengunjung.
const hosts = [
  'https://image.tmdb.org/',
  'https://lastfm-img.freetls.fastly.net/',
  'https://lastfm.freetls.fastly.net/',
]

export function safeImage(url: string | null) {
  return url && hosts.some((host) => url.startsWith(host)) ? url : null
}
