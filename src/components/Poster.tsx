export default function Poster({ path }: { path: string | null }) {
  const size = 'h-18 w-12 shrink-0 rounded bg-stone-800'
  if (!path) return <span aria-hidden className={size} />
  return <img src={`https://image.tmdb.org/t/p/w92${path}`} alt="" className={`${size} object-cover`} />
}
