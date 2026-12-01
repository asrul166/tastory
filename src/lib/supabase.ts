import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// null kalau env belum diisi, supaya halaman publik tetap tampil.
export const supabase = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null
