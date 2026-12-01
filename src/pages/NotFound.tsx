import { Link } from 'react-router'

export default function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-bold">404</h1>
      <p className="mt-2 text-stone-400">Halaman tidak ditemukan.</p>
      <Link to="/" className="mt-4 inline-block underline">
        Kembali ke beranda
      </Link>
    </>
  )
}
