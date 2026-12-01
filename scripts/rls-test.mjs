// Tes Task 2: user A tidak bisa mengubah data user B, username dobel ditolak.
// Butuh "Allow anonymous sign-ins" aktif sementara. Jalankan: npm run test:rls
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY

async function newUser() {
  const client = createClient(url, key, { auth: { persistSession: false } })
  const { data, error } = await client.auth.signInAnonymously()
  assert.ifError(error)
  return { client, id: data.user.id }
}

// Harus berhasil. Ini juga memastikan penolakan di bawah bukan karena grant hilang.
async function ok(query) {
  const { data, error } = await query
  assert.ifError(error)
  return data
}

// Disaring RLS: tanpa error dan tidak ada baris yang tersentuh.
async function untouched(label, query) {
  assert.deepEqual(await ok(query), [], `BOCOR: ${label}`)
  console.log(`ok  ${label}`)
}

// Ditolak database karena hak akses atau policy.
async function denied(label, query) {
  const { error } = await query
  assert.equal(error?.code, '42501', `BOCOR: ${label}`)
  console.log(`ok  ${label}`)
}

// Pemilik harus bisa, supaya penolakan untuk orang lain ada artinya.
async function owner(label, query) {
  assert.equal((await ok(query)).length, 1, `pemilik gagal: ${label}`)
  console.log(`ok  ${label}`)
}

const a = await newUser()
const b = await newUser()
const suffix = Date.now().toString(36)
const nameA = `tes_a_${suffix}`

await ok(a.client.from('profiles').insert({ id: a.id, username: nameA }))
await denied(
  'A membuat profil atas nama B',
  a.client.from('profiles').insert({ id: b.id, username: `x_${suffix}` }).select(),
)

const dup = await b.client.from('profiles').insert({ id: b.id, username: nameA })
assert.equal(dup.error?.code, '23505', 'username dobel harus ditolak')
console.log('ok  username dobel ditolak')

await ok(b.client.from('profiles').insert({ id: b.id, username: `tes_b_${suffix}` }))
const fav = { user_id: b.id, kind: 'film', position: 1, ref_id: '1', title: 'Punya B' }
await ok(b.client.from('favorites').insert(fav))
const mine = (table) => b.client.from(table)
await owner('B mengubah profil sendiri', mine('profiles').update({ bio: 'bio B', display_name: 'B' }).eq('id', b.id).select())
await owner('B mengubah favorit sendiri', mine('favorites').update({ title: 'Favorit B' }).eq('user_id', b.id).select())

const profiles = () => a.client.from('profiles')
const favorites = () => a.client.from('favorites')
await untouched('A mengubah profil B', profiles().update({ bio: 'diubah A' }).eq('id', b.id).select())
await denied('A menghapus profil B', profiles().delete().eq('id', b.id).select())
await untouched('A mengubah favorit B', favorites().update({ title: 'diubah A' }).eq('user_id', b.id).select())
await untouched('A menghapus favorit B', favorites().delete().eq('user_id', b.id).select())
await denied('A menambah favorit untuk B', favorites().insert({ ...fav, position: 2 }).select())
await denied(
  'B mengubah kolom hidden sendiri',
  b.client.from('profiles').update({ hidden: false }).eq('id', b.id).select(),
)
await denied(
  'A menulis tabel films',
  a.client.from('films').insert({ tmdb_id: 999999999, title: 'x' }).select(),
)

const [film] = await ok(a.client.from('films').select('tmdb_id').limit(1))
if (film) {
  const entry = { user_id: b.id, tmdb_id: film.tmdb_id, watched_on: '2026-01-01' }
  const diary = () => a.client.from('diary_entries')
  await ok(b.client.from('diary_entries').insert(entry))
  await untouched('A mengubah diary B', diary().update({ note: 'diubah A' }).eq('user_id', b.id).select())
  await untouched('A menghapus diary B', diary().delete().eq('user_id', b.id).select())
  await denied('A menambah diary untuk B', diary().insert(entry).select())
} else {
  console.log('DILEWATI  tes diary: tabel films masih kosong')
}

const [profileB] = await ok(a.client.from('profiles').select('bio').eq('id', b.id))
assert.equal(profileB.bio, 'bio B')
const favsB = await ok(a.client.from('favorites').select('title').eq('user_id', b.id))
assert.deepEqual(favsB, [{ title: 'Favorit B' }])
console.log('ok  data B tetap utuh\nSelesai.')
