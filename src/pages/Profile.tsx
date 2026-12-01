import { useParams } from 'react-router'
import NotFound from './NotFound.tsx'

export default function Profile() {
  const { handle = '' } = useParams()

  // React Router tidak mendukung segmen "/@:username", jadi awalan "@" dicek di sini.
  if (!handle.startsWith('@') || handle.length === 1) return <NotFound />

  return (
    <>
      <h1 className="text-2xl font-bold">{handle}</h1>
      <p className="mt-2 text-stone-400">Profil belum tersedia.</p>
    </>
  )
}
