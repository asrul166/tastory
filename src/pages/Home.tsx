import AccountPanel from '../components/AccountPanel.tsx'

export default function Home() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Pamerkan seleramu dalam satu halaman.</h1>
      <p className="mt-3 text-stone-300">
        4 film favorit, 4 album favorit, diary film, dan musik yang kamu putar. Bagikan lewat satu
        link di bio.
      </p>
      <AccountPanel />
    </>
  )
}
