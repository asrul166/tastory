import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase.ts'

export type Account =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'guest' }
  | { status: 'user'; userId: string; username: string | null }

export function useAccount() {
  // undefined = sesi belum diketahui
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null)
  const [result, setResult] = useState<{ userId: string; username: string | null; failed: boolean }>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id

  useEffect(() => {
    if (!supabase || !userId) return
    let cancelled = false
    supabase
      .from('profiles')
      .select('username')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!cancelled) setResult({ userId, username: data?.username ?? null, failed: !!error })
      })
    return () => {
      cancelled = true
    }
  }, [userId, attempt])

  const reload = useCallback(() => {
    setResult(undefined)
    setAttempt((n) => n + 1)
  }, [])

  let account: Account
  if (session === undefined) account = { status: 'loading' }
  else if (!userId) account = { status: 'guest' }
  else if (result?.userId !== userId) account = { status: 'loading' }
  else if (result.failed) account = { status: 'error' }
  else account = { status: 'user', userId, username: result.username }

  return { account, reload }
}
