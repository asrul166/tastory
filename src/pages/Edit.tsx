import AccountPanel from '../components/AccountPanel.tsx'
import Favorites from '../components/Favorites.tsx'
import LastfmSettings from '../components/LastfmSettings.tsx'
import { useAccount } from '../lib/useAccount.ts'

export default function Edit() {
  const { account } = useAccount()

  return (
    <>
      <h1 className="text-2xl font-bold">Atur profil</h1>
      {account.status === 'user' && account.username ? (
        <>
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
