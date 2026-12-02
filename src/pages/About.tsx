export default function About() {
  return (
    <>
      <h1 className="text-2xl font-bold">Tentang</h1>
      <p className="mt-2 text-stone-400">Data dan poster film berasal dari TMDB.</p>
      <p className="mt-2 text-stone-400">
        Data album berasal dari{' '}
        <a href="https://www.deezer.com/" className="underline">
          Deezer
        </a>
        . Lagu yang diputar, artis dan lagu teratas berasal dari{' '}
        <a href="https://www.last.fm/" className="underline">
          Last.fm
        </a>
        .
      </p>
      <p className="mt-2 text-stone-400">
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </p>
    </>
  )
}
