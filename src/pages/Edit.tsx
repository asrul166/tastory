import { Link } from 'react-router'
import AccountPanel from '../components/AccountPanel.tsx'
import Favorites from '../components/Favorites.tsx'
import LastfmSettings from '../components/LastfmSettings.tsx'
import ProfileForm from '../components/ProfileForm.tsx'
import { useAccount } from '../lib/useAccount.ts'

export default function Edit() {
  const { account } = useAccount()

  return (
    <>
      <h1 className="text-2xl font-bold">Atur profil</h1>
      {account.status === 'user' && account.username ? (
        <>
          <p className="mt-2">
            <Link to={`/@${account.username}`} className="underline">
              Lihat profilku
            </Link>
          </p>
          <ProfileForm userId={account.userId} />
          <Favorites userId={account.userId} kind="film" />
          <Favorites userId={account.userId} kind="album" />
          <LastfmSettings userId={account.userId} handle={account.username} />
        </>
      ) : (
        // Belum login atau belum punya username. Muat ulang setelah username tersimpan.
        <AccountPanel onProfileSaved={() => window.location.reload()} />
      )}
    </>
  )
}
