import { useState } from 'react'
import { supabase } from '../lib/supabase.ts'

export default function LoginButton() {
  const [error, setError] = useState('')

  async function login() {
    if (!supabase) return
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/` },
    })
    if (error) setError('Gagal memulai login. Coba lagi.')
  }

  return (
    <>
      <button
        type="button"
        onClick={login}
        disabled={!supabase}
        className="mt-6 w-full rounded-lg bg-amber-400 px-4 py-3 font-semibold text-stone-950 disabled:opacity-50"
      >
        {supabase ? 'Masuk dengan Google' : 'Login belum tersedia'}
      </button>
      {error && <p className="mt-2 text-red-400">{error}</p>}
    </>
  )
}
