import { useState } from 'react'
import AccountPanel from '../components/AccountPanel.tsx'
import DiaryForm from '../components/DiaryForm.tsx'
import FilmSearch, { type Film } from '../components/FilmSearch.tsx'
import { useAccount } from '../lib/useAccount.ts'

export default function Add() {
  const { account } = useAccount()
  const [film, setFilm] = useState<Film>()
  const [saved, setSaved] = useState('')

  let content
  if (account.status !== 'user' || !account.username) {
    // Belum login atau belum punya username. Muat ulang setelah username tersimpan.
    content = <AccountPanel onProfileSaved={() => window.location.reload()} />
  } else if (film) {
    content = (
      <DiaryForm
        userId={account.userId}
        film={film}
        onCancel={() => setFilm(undefined)}
        onSaved={() => {
          setSaved(film.title)
          setFilm(undefined)
        }}
      />
    )
  } else {
    content = (
      <>
        {saved && <p className="mt-3 text-emerald-400">“{saved}” masuk diary.</p>}
        <FilmSearch
          onSelect={(next) => {
            setSaved('')
            setFilm(next)
          }}
        />
      </>
    )
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Tambah film</h1>
      {content}
    </>
  )
}
