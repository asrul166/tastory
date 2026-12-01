import { useState, type SubmitEvent } from 'react'
import { supabase } from '../lib/supabase.ts'
import type { Film } from './FilmSearch.tsx'

// Tanggal lokal. toISOString() memakai UTC, yang di WIB masih "kemarin" sebelum jam 7.
function today() {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const field = 'mt-1 w-full rounded-lg border border-stone-700 bg-stone-900 px-4 py-3'

type Props = { userId: string; film: Film; onSaved: () => void; onCancel: () => void }

export default function DiaryForm({ userId, film, onSaved, onCancel }: Props) {
  const [watchedOn, setWatchedOn] = useState(today)
  const [rating, setRating] = useState('')
  const [note, setNote] = useState('')
  const [rewatch, setRewatch] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function save(event: SubmitEvent) {
    event.preventDefault()
    if (!supabase) return
    setSaving(true)
    setError('')
    const { error } = await supabase.from('diary_entries').insert({
      user_id: userId,
      tmdb_id: film.tmdb_id,
      watched_on: watchedOn,
      rating: rating ? Number(rating) : null,
      note: note.trim() || null,
      rewatch,
    })
    setSaving(false)
    if (error) setError('Gagal menyimpan. Coba lagi.')
    else onSaved()
  }

  return (
    <form onSubmit={save} className="mt-4 space-y-4">
      <p className="text-lg font-semibold">
        {film.title} <span className="text-stone-400">{film.year}</span>
      </p>
      <label className="block">
        Tanggal nonton
        <input
          type="date"
          required
          max={today()}
          value={watchedOn}
          onChange={(event) => setWatchedOn(event.target.value)}
          className={field}
        />
      </label>
      <label className="block">
        Bintang
        <select value={rating} onChange={(event) => setRating(event.target.value)} className={field}>
          <option value="">Tanpa bintang</option>
          {[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5].map((value) => (
            <option key={value} value={value}>
              {value} ★
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        Catatan ({note.length}/280)
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={280}
          rows={4}
          className={field}
        />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={rewatch} onChange={(e) => setRewatch(e.target.checked)} />
        Nonton ulang
      </label>
      {error && <p className="text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-amber-400 px-4 py-3 font-semibold text-stone-950 disabled:opacity-50"
      >
        {saving ? 'Menyimpan…' : 'Simpan ke diary'}
      </button>
      <button type="button" onClick={onCancel} className="underline">
        Pilih film lain
      </button>
    </form>
  )
}
