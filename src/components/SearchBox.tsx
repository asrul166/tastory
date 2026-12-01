import { useState, type ReactNode, type SubmitEvent } from 'react'
import { supabase } from '../lib/supabase.ts'

type Props<T> = {
  // Nama Edge Function dan nama daftar di jawabannya.
  fn: string
  field: string
  // Isi tambahan untuk badan permintaan.
  extra?: Record<string, string>
  label: string
  emptyText: string
  itemKey: (item: T) => string | number
  renderItem: (item: T) => ReactNode
  onSelect: (item: T) => void
}

export default function SearchBox<T>(props: Props<T>) {
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<T[]>()
  const [error, setError] = useState('')
  const [searching, setSearching] = useState(false)

  async function search(event: SubmitEvent) {
    event.preventDefault()
    if (!supabase || !query.trim()) return
    setSearching(true)
    setError('')
    const { data, error } = await supabase.functions.invoke<Record<string, T[]>>(props.fn, {
      body: { ...props.extra, query },
    })
    setSearching(false)
    setItems(data?.[props.field])
    if (!error) return
    if (error.context instanceof Response && error.context.status === 401) {
      setError('Sesi loginmu berakhir. Buka beranda, klik Keluar, lalu masuk lagi.')
    } else setError('Pencarian gagal. Coba lagi.')
  }

  return (
    <>
      <form onSubmit={search} className="mt-4 flex gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={100}
          aria-label={props.label}
          placeholder={props.label}
          className="min-w-0 flex-1 rounded-lg border border-stone-700 bg-stone-900 px-4 py-3"
        />
        <button
          type="submit"
          disabled={searching}
          className="rounded-lg bg-amber-400 px-4 py-3 font-semibold text-stone-950 disabled:opacity-50"
        >
          {searching ? 'Mencari…' : 'Cari'}
        </button>
      </form>
      {error && <p className="mt-2 text-red-400">{error}</p>}
      {items?.length === 0 && <p className="mt-4 text-stone-400">{props.emptyText}</p>}
      <ul className="mt-4 space-y-2">
        {items?.map((item) => (
          <li key={props.itemKey(item)}>
            <button
              type="button"
              onClick={() => props.onSelect(item)}
              className="flex w-full items-center gap-3 rounded-lg p-1 text-left hover:bg-stone-900"
            >
              {props.renderItem(item)}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
