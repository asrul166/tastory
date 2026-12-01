import { useState, type SubmitEvent } from 'react'
import { supabase } from '../lib/supabase.ts'

export default function UsernameForm({ userId, onSaved }: { userId: string; onSaved: () => void }) {
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function save(event: SubmitEvent) {
    event.preventDefault()
    if (!supabase) return
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      setError('3–20 karakter: huruf a–z, angka, atau _.')
      return
    }
    setSaving(true)
    setError('')
    const { error } = await supabase.from('profiles').insert({ id: userId, username })
    setSaving(false)
    if (!error) onSaved()
    else if (error.code === '23505') setError('Username sudah dipakai.')
    else if (error.code === '23514') setError('Username ini tidak bisa dipakai.')
    else setError('Gagal menyimpan. Coba lagi.')
  }

  return (
    <form onSubmit={save} className="mt-6">
      <label htmlFor="username" className="block font-semibold">
        Pilih username
      </label>
      <input
        id="username"
        value={username}
        onChange={(event) => setUsername(event.target.value.toLowerCase())}
        maxLength={20}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        className="mt-2 w-full rounded-lg border border-stone-700 bg-stone-900 px-4 py-3"
      />
      {error && <p className="mt-2 text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={saving}
        className="mt-3 w-full rounded-lg bg-amber-400 px-4 py-3 font-semibold text-stone-950 disabled:opacity-50"
      >
        {saving ? 'Menyimpan…' : 'Simpan'}
      </button>
    </form>
  )
}
