import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Recent, TopCharts } from '../components/Music.tsx'
import ProfileDiary from '../components/ProfileDiary.tsx'
import ProfileFavorites from '../components/ProfileFavorites.tsx'
import { supabase } from '../lib/supabase.ts'
import { useAccount } from '../lib/useAccount.ts'
import NotFound from './NotFound.tsx'

export default function Profile() {
  const { handle = '' } = useParams()
  const username = handle.slice(1).toLowerCase()

  // React Router tidak mendukung segmen "/@:username", jadi awalan "@" dicek di sini.
  if (!handle.startsWith('@') || !/^[a-z0-9_]{3,20}$/.test(username))
    return (
      <div className="wrap py-8">
        <NotFound />
      </div>
    )

  return <ProfileView key={username} username={username} />
}

type Row = {
  id: string
  username: string
  display_name: string | null
  bio: string | null
  lastfm_username: string | null
  theme: string
}

const button = 'inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm'
const primary = `${button} bg-pop font-semibold text-on-pop`
const secondary = `${button} border border-band-line font-medium`

function CopyLink({ className }: { className: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Browser menolak akses clipboard: alamatnya tetap ada di address bar.
    }
  }

  return (
    <button type="button" onClick={copy} className={className}>
      <svg
        aria-hidden
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
      </svg>
      <span aria-live="polite">{copied ? 'Tersalin' : 'Salin link'}</span>
    </button>
  )
}

function ProfileView({ username }: { username: string }) {
  const { account } = useAccount()
  // undefined = memuat, null = tidak ada (atau disembunyikan)
  const [profile, setProfile] = useState<Row | null | undefined>(supabase ? undefined : null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    supabase
      .from('profiles')
      .select('id, username, display_name, bio, lastfm_username, theme')
      .eq('username', username)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setFailed(true)
        else setProfile(data)
      })
    return () => {
      cancelled = true
    }
  }, [username, attempt])

  // Tema berlaku untuk seluruh halaman selama profil dibuka (warnanya ada di index.css).
  const theme = profile?.theme
  useEffect(() => {
    if (!theme) return
    document.documentElement.dataset.theme = theme
    return () => {
      delete document.documentElement.dataset.theme
    }
  }, [theme])

  if (failed)
    return (
      <div className="wrap py-8">
        <p className="text-danger">Gagal memuat profil.</p>
        <button
          type="button"
          onClick={() => {
            setFailed(false)
            setAttempt((n) => n + 1)
          }}
          className="mt-2 min-h-11 underline"
        >
          Coba lagi
        </button>
      </div>
    )
  if (profile === undefined)
    return (
      <div className="bg-band text-band-muted">
        <p className="wrap pb-10">Memuat…</p>
      </div>
    )
  if (profile === null)
    return (
      <div className="wrap py-8">
        <NotFound />
      </div>
    )

  const owner = account.status === 'user' && account.userId === profile.id
  const name = profile.display_name || `@${profile.username}`

  return (
    <>
      <section className="bg-band text-band-ink">
        <div className="wrap space-y-8 pt-4 pb-10">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <span
                aria-hidden
                className="font-display flex size-18 shrink-0 items-center justify-center rounded-full bg-pop text-3xl font-bold text-on-pop uppercase"
              >
                {(profile.display_name || profile.username).charAt(0)}
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-[clamp(1.75rem,6vw,2.5rem)] leading-tight font-bold tracking-tight wrap-anywhere">
                  {name}
                </h1>
                {profile.display_name && <p className="text-band-muted">@{profile.username}</p>}
              </div>
            </div>
            {profile.bio && (
              <p className="max-w-xl leading-relaxed whitespace-pre-line">{profile.bio}</p>
            )}
            <div className="flex flex-wrap gap-3">
              {owner ? (
                <>
                  <Link to="/edit" className={primary}>
                    Atur profil
                  </Link>
                  <Link to="/tambah" className={secondary}>
                    Tambah film
                  </Link>
                  <CopyLink className={secondary} />
                </>
              ) : (
                <CopyLink className={primary} />
              )}
            </div>
          </div>

          {profile.lastfm_username ? (
            <Recent handle={profile.username} owner={owner} />
          ) : (
            owner && (
              <p className="rounded-2xl border border-dashed border-band-line p-4 text-band-muted">
                <Link to="/edit" className="font-semibold text-band-ink underline">
                  Hubungkan Last.fm
                </Link>{' '}
                untuk menampilkan musik yang kamu putar.
              </p>
            )
          )}
        </div>
      </section>

      <ProfileFavorites userId={profile.id} owner={owner} />

      <div className="wrap flex flex-wrap gap-12 py-12">
        <ProfileDiary userId={profile.id} owner={owner} />
        {profile.lastfm_username && <TopCharts handle={profile.username} owner={owner} />}
      </div>
    </>
  )
}
