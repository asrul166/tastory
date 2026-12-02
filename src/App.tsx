import type { ReactNode } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import { APP_NAME } from './config.ts'
import { useAccount } from './lib/useAccount.ts'
import Add from './pages/Add.tsx'
import About from './pages/About.tsx'
import Edit from './pages/Edit.tsx'
import Home from './pages/Home.tsx'
import NotFound from './pages/NotFound.tsx'
import Profile from './pages/Profile.tsx'

// Halaman biasa: isi di kolom tengah. Beranda dan profil mengatur lebarnya sendiri.
const plain = (page: ReactNode) => <div className="wrap py-8">{page}</div>

export default function App() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-band text-band-ink">
        <div className="wrap flex min-h-16 items-center justify-between gap-3 pt-2">
          <Link
            to="/"
            className="font-display inline-flex min-h-11 items-center text-xl font-bold tracking-tight"
          >
            {APP_NAME}
          </Link>
          <HeaderLink />
        </div>
      </header>

      <main className="flex-1 wrap-break-word">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/edit" element={plain(<Edit />)} />
          <Route path="/tambah" element={plain(<Add />)} />
          <Route path="/tentang" element={plain(<About />)} />
          <Route path="/:handle" element={<Profile />} />
          <Route path="*" element={plain(<NotFound />)} />
        </Routes>
      </main>

      <footer className="wrap pb-8">
        <div className="space-y-2 border-t border-line pt-6 text-sm text-muted">
          <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
          <p>
            Data album dari{' '}
            <a href="https://www.deezer.com/" target="_blank" rel="noreferrer" className="underline">
              Deezer
            </a>
            . Data musik dari{' '}
            <a href="https://www.last.fm/" target="_blank" rel="noreferrer" className="underline">
              Last.fm
            </a>
            .{' '}
            <Link to="/tentang" className="underline">
              Tentang Tastory
            </Link>
          </p>
        </div>
      </footer>
    </div>
  )
}

const pill =
  'inline-flex min-h-11 items-center rounded-full border border-band-line px-4 text-sm font-medium'

function HeaderLink() {
  const { account } = useAccount()
  const { pathname } = useLocation()

  // Di beranda tombol masuk sudah ada di bagian atas halaman.
  if (account.status === 'guest' && pathname !== '/')
    return (
      <Link to="/" className={pill}>
        Masuk
      </Link>
    )
  if (account.status === 'user')
    return (
      <Link to={account.username ? `/@${account.username}` : '/edit'} className={pill}>
        Profilku
      </Link>
    )
  return null
}
