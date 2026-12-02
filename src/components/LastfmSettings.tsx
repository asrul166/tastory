import { Fragment, useEffect, useState, type SubmitEvent } from 'react'
import { callLastfm, errorText } from '../lib/lastfm.ts'
import { supabase } from '../lib/supabase.ts'
import { Recent, TopCharts } from './Music.tsx'

type Props = { userId: string; handle: string }

export default function LastfmSettings({ userId, handle }: Props) {
  // undefined = belum dimuat, '' = belum diisi
  const [saved, setSaved] = useState<string>()
  const [input, setInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    supabase
      .from('profiles')
      .select('lastfm_username')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) return setError('Gagal memuat username Last.fm. Muat ulang halaman.')
        setSaved(data.lastfm_username ?? '')
        setInput(data.lastfm_username ?? '')
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  async function save(event: SubmitEvent) {
    event.preventDefault()
    if (!supabase) return
    const username = input.trim()
    setSaving(true)
    setError('')
    // Dikosongkan = lepas Last.fm. Selain itu, cek dulu akunnya ada dan terbuka.
    const check = username
      ? await callLastfm({ method: 'user.getRecentTracks', user: username })
      : undefined
    // Saat Last.fm menolak Tastory, akunnya tidak bisa dicek: simpan saja apa adanya.
    if (check?.error && check.error !== 'unavailable') setError(errorText[check.error])
    else {
      const { error } = await supabase
        .from('profiles')
        .update({ lastfm_username: username || null })
        .eq('id', userId)
      if (error) setError('Gagal menyimpan. Coba lagi.')
      else setSaved(username)
    }
    setSaving(false)
  }

  return (
    <>
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Last.fm</h2>
        <p className="mt-1 text-sm text-stone-400">
          Isi username Last.fm untuk menampilkan musik yang kamu putar. Profil Last.fm harus publik.
          Kosongkan lalu simpan untuk melepasnya.
        </p>
        <form onSubmit={save} className="mt-3 flex gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={saved === undefined}
            maxLength={30}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-label="Username Last.fm"
            placeholder="Username Last.fm"
            className="min-w-0 flex-1 rounded-lg border border-stone-700 bg-stone-900 px-4 py-3"
          />
          <button
            type="submit"
            disabled={saving || saved === undefined}
            className="rounded-lg bg-amber-400 px-4 py-3 font-semibold text-stone-950 disabled:opacity-50"
          >
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </form>
        {error && <p className="mt-2 text-red-400">{error}</p>}
      </section>
      {/* key: muat ulang blok musik setelah username diganti. */}
      {saved && (
        <Fragment key={saved}>
          <Recent handle={handle} owner />
          <TopCharts handle={handle} owner />
        </Fragment>
      )}
    </>
  )
}
