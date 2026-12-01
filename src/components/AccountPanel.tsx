import { Link } from 'react-router'
import { supabase } from '../lib/supabase.ts'
import { useAccount } from '../lib/useAccount.ts'
import LoginButton from './LoginButton.tsx'
import UsernameForm from './UsernameForm.tsx'

export default function AccountPanel({ onProfileSaved }: { onProfileSaved?: () => void }) {
  const { account, reload } = useAccount()

  if (account.status === 'loading') return <p className="mt-6 text-stone-400">Memuat…</p>
  if (account.status === 'guest') return <LoginButton />

  const logout = (
    // scope local: keluar di sini tidak mematikan sesi di perangkat atau situs lain.
    <button
      type="button"
      onClick={() => supabase?.auth.signOut({ scope: 'local' })}
      className="mt-6 block underline"
    >
      Keluar
    </button>
  )

  if (account.status === 'error')
    return (
      <>
        <p className="mt-6 text-red-400">Gagal memuat profilmu.</p>
        <button type="button" onClick={reload} className="mt-2 underline">
          Coba lagi
        </button>
        {logout}
      </>
    )

  return (
    <>
      {account.username ? (
        <p className="mt-6">
          Masuk sebagai{' '}
          <Link to={`/@${account.username}`} className="font-semibold underline">
            @{account.username}
          </Link>
          {' · '}
          <Link to="/tambah" className="underline">
            Tambah film
          </Link>
          {' · '}
          <Link to="/edit" className="underline">
            Atur favorit
          </Link>
        </p>
      ) : (
        <UsernameForm userId={account.userId} onSaved={onProfileSaved ?? reload} />
      )}
      {logout}
    </>
  )
}
