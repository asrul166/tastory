import { useEffect, useState } from 'react'
import { supabase } from './supabase.ts'

export type RecentTrack = {
  url: string
  title: string
  artist: string
  image_url: string | null
  now_playing: boolean
  played_at: number | null // detik sejak 1970
}

export type TopItem = { url: string; title: string; artist: string | null; plays: number }

// 'none': profil ini tidak punya username Last.fm.
// 'unavailable': Last.fm menolak API key Tastory (sejak 1 Desember 2026 butuh langganan Pro).
export type LastfmError = 'none' | 'not_found' | 'private' | 'auth' | 'unavailable' | 'failed'

export const errorText: Record<LastfmError, string> = {
  none: 'Username Last.fm belum diisi.',
  not_found: 'Username Last.fm tidak ditemukan. Periksa ejaannya.',
  private:
    'Riwayat putar akun Last.fm ini disembunyikan. Matikan “Hide recent listening information” di pengaturan privasi Last.fm.',
  auth: 'Sesi loginmu berakhir. Buka beranda, klik Keluar, lalu masuk lagi.',
  unavailable:
    'Blok musik nonaktif sementara: sejak 1 Desember 2026 Last.fm membatasi API-nya untuk langganan Pro. Pengunjung tidak melihat blok ini sampai aktif lagi.',
  failed: 'Last.fm sedang tidak bisa dihubungi. Coba lagi nanti.',
}

export async function callLastfm<T>(
  body: Record<string, string>,
): Promise<{ data: T; error?: undefined } | { data?: undefined; error: LastfmError }> {
  if (!supabase) return { error: 'failed' }
  const { data, error } = await supabase.functions.invoke<T>('lastfm', { body })
  if (!error && data) return { data }
  if (!(error?.context instanceof Response)) return { error: 'failed' }
  const code = (await error.context.json().catch(() => null))?.error
  return { error: code && Object.hasOwn(errorText, code) ? (code as LastfmError) : 'failed' }
}

// undefined = masih memuat.
export function useLastfm<T>(body: Record<string, string>) {
  const key = JSON.stringify(body)
  const [result, setResult] = useState<{
    key: string
    value: Awaited<ReturnType<typeof callLastfm<T>>>
  }>()

  useEffect(() => {
    let cancelled = false
    callLastfm<T>(JSON.parse(key)).then((value) => {
      if (!cancelled) setResult({ key, value })
    })
    return () => {
      cancelled = true
    }
  }, [key])

  return result?.key === key ? result.value : undefined
}
