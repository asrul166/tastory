export function posterUrl(path: string | null, width: 92 | 342) {
  return path && `https://image.tmdb.org/t/p/w${width}${path}`
}
