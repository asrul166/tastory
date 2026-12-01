import { Link, Route, Routes } from 'react-router'
import { APP_NAME } from './config.ts'
import Add from './pages/Add.tsx'
import About from './pages/About.tsx'
import Edit from './pages/Edit.tsx'
import Home from './pages/Home.tsx'
import NotFound from './pages/NotFound.tsx'
import Profile from './pages/Profile.tsx'

export default function App() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4">
      <header className="py-4">
        <Link to="/" className="text-lg font-bold tracking-tight">
          {APP_NAME}
        </Link>
      </header>

      <main className="flex-1 py-6 wrap-break-word">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/edit" element={<Edit />} />
          <Route path="/tambah" element={<Add />} />
          <Route path="/tentang" element={<About />} />
          <Route path="/:handle" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="py-4 text-sm text-stone-400">
        <Link to="/tentang" className="underline">
          Tentang
        </Link>
        <p className="mt-2">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      </footer>
    </div>
  )
}
