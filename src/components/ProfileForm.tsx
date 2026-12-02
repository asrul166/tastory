import { useEffect, useState, type SubmitEvent } from 'react'
import { THEMES } from '../config.ts'
import { supabase } from '../lib/supabase.ts'

const field = 'mt-1 w-full rounded-lg border border-stone-700 bg-stone-900 px-4 py-3'

type Values = { display_name: string; bio: string; theme: string }

export default function ProfileForm({ userId }: { userId: string }) {
  const [values, setValues] = useState<Values>()
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<'saved' | 'load-failed' | 'save-failed'>()

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    supabase
      .from('profiles')
      .select('display_name, bio, theme')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) return setStatus('load-failed')
        setValues({
          display_name: data.display_name ?? '',
          bio: data.bio ?? '',
          theme: data.theme,
        })
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  function change(next: Partial<Values>) {
    setStatus(undefined)
    setValues((current) => current && { ...current, ...next })
  }

  async function save(event: SubmitEvent) {
    event.preventDefault()
    if (!supabase || !values) return
    setSaving(true)
    setStatus(undefined)
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: values.display_name.trim() || null,
        bio: values.bio.trim() || null,
        theme: values.theme,
      })
      .eq('id', userId)
    setSaving(false)
    setStatus(error ? 'save-failed' : 'saved')
  }

  if (status === 'load-failed')
    return <p className="mt-6 text-red-400">Gagal memuat profil. Muat ulang halaman.</p>
  if (!values) return <p className="mt-6 text-stone-400">Memuat…</p>

  return (
    <form onSubmit={save} className="mt-6 space-y-4">
      <label className="block">
        Nama
        <input
          value={values.display_name}
          onChange={(event) => change({ display_name: event.target.value })}
          maxLength={50}
          className={field}
        />
      </label>
      <label className="block">
        Bio ({values.bio.length}/160)
        <textarea
          value={values.bio}
          onChange={(event) => change({ bio: event.target.value })}
          maxLength={160}
          rows={3}
          className={field}
        />
      </label>
      <label className="block">
        Tema
        <select
          value={values.theme}
          onChange={(event) => change({ theme: event.target.value })}
          className={field}
        >
          {Object.entries(THEMES).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {status === 'save-failed' && <p className="text-red-400">Gagal menyimpan. Coba lagi.</p>}
      {status === 'saved' && <p className="text-emerald-400">Tersimpan.</p>}
      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-lg bg-amber-400 px-4 py-3 font-semibold text-stone-950 disabled:opacity-50"
      >
        {saving ? 'Menyimpan…' : 'Simpan profil'}
      </button>
    </form>
  )
}
