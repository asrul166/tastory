import AccountPanel from '../components/AccountPanel.tsx'

// Contoh profil di beranda. Bukan data pengguna sungguhan.
const sampleFilms = [
  ['Past Lives', 'bg-[#ffc2dd] text-[#2a0a1c]'],
  ['Aftersun', 'bg-[#8fb0ff] text-[#092d8c]'],
  ['Parasite', 'bg-[#1e4fd8] text-white'],
  ['Spirited Away', 'bg-[#ff5fae] text-[#2a0a1c]'],
]
const sampleAlbums = [
  ['Blonde', 'bg-[#b9c9ff] text-[#092d8c]'],
  ['To Pimp a Butterfly', 'bg-[#3d63f0] text-white'],
  ['Rumours', 'bg-[#ffd1e8] text-[#3a0a24]'],
  ['Currents', 'bg-[#9db4ff] text-[#092d8c]'],
]

const features = [
  {
    title: 'Favorit',
    text: 'Empat film, empat album. Cukup untuk menceritakan siapa kamu.',
    icon: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4" />
      </>
    ),
  },
  {
    title: 'Diary',
    text: 'Catat film yang baru ditonton, lengkap dengan nilai bintang dan satu kalimat.',
    icon: <path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5M9 8h7M9 12h5" />,
  },
  {
    title: 'Musik',
    text: 'Hubungkan Last.fm: lagu yang sedang diputar, artis dan lagu teratas. Tanpa Last.fm pun profilmu tetap utuh.',
    icon: (
      <>
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </>
    ),
  },
]

const steps = [
  ['Masuk dengan Google', 'Pilih username. Itu jadi alamat profilmu.'],
  ['Pilih 4 film dan 4 album', 'Cari judulnya, poster dan sampul terisi sendiri.'],
  ['Pasang link di bio', 'Profilmu bisa dibuka siapa saja tanpa login.'],
]

function Tiles({ items, square }: { items: string[][]; square?: boolean }) {
  return (
    <ul className="grid grid-cols-4 gap-2">
      {items.map(([title, color]) => (
        <li
          key={title}
          className={`${square ? 'aspect-square' : 'aspect-2/3'} ${color} font-display flex items-end rounded-md p-1.5 text-xs leading-tight font-bold wrap-anywhere`}
        >
          {title}
        </li>
      ))}
    </ul>
  )
}

export default function Home() {
  return (
    <>
      <section id="mulai" className="bg-band text-band-ink">
        <div className="wrap flex flex-wrap items-end gap-x-12 gap-y-10 pt-10">
          <div className="on-band min-w-0 flex-[1_1_22rem] pb-14">
            <p className="text-sm font-semibold text-pop">Film dan musik, satu halaman</p>
            <h1 className="font-display mt-4 text-[clamp(2.5rem,7vw,4rem)] leading-none font-bold tracking-tight text-balance">
              Selera kamu, dalam satu link.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-band-muted">
              Pilih 4 film dan 4 album favorit, catat film yang kamu tonton, tampilkan lagu yang
              sedang diputar. Pasang di bio.
            </p>
            <div className="max-w-sm">
              <AccountPanel />
            </div>
          </div>

          <figure className="mx-auto w-full max-w-sm min-w-0 flex-[1_1_18rem] rounded-t-3xl bg-card p-5 pb-7 text-card-ink">
            <figcaption className="flex items-center gap-3">
              <span
                aria-hidden
                className="font-display flex size-11 items-center justify-center rounded-full bg-pop text-xl font-bold text-on-pop"
              >
                S
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">Sari Anindya</span>
                <span className="text-sm text-card-muted">Contoh profil</span>
              </span>
            </figcaption>
            <p className="mt-4 mb-2 text-xs font-semibold text-card-muted">Film favorit</p>
            <Tiles items={sampleFilms} />
            <p className="mt-4 mb-2 text-xs font-semibold text-card-muted">Album favorit</p>
            <Tiles items={sampleAlbums} square />
          </figure>
        </div>
      </section>

      <div className="wrap space-y-16 py-16">
        <section className="grid gap-8 sm:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="space-y-2.5">
              <span
                aria-hidden
                className="flex size-11 items-center justify-center rounded-xl bg-track text-accent"
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {feature.icon}
                </svg>
              </span>
              <h2 className="font-display text-xl font-bold">{feature.title}</h2>
              <p className="leading-relaxed text-muted">{feature.text}</p>
            </div>
          ))}
        </section>

        <section>
          <h2 className="font-display text-3xl font-bold tracking-tight">Jadi dalam dua menit</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title} className="space-y-1.5 border-t-2 border-ink pt-4">
                <span className="font-display block text-3xl font-bold text-accent">{i + 1}</span>
                <span className="block font-semibold">{title}</span>
                <span className="block leading-relaxed text-muted">{text}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-pop px-8 py-10 text-on-pop">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight">Siap pamer selera?</h2>
            <p className="mt-1">Gratis, tanpa iklan.</p>
          </div>
          <a
            href="#mulai"
            className="inline-flex min-h-13 items-center rounded-full bg-on-pop px-7 font-semibold text-pop"
          >
            Mulai sekarang
          </a>
        </section>
      </div>
    </>
  )
}
