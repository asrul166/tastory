export default function Poster({ src, square }: { src: string | null; square?: boolean }) {
  const size = `${square ? 'h-12' : 'h-18'} w-12 shrink-0 rounded bg-stone-800`
  if (!src) return <span aria-hidden className={size} />
  return <img src={src} alt="" className={`${size} object-cover`} />
}
