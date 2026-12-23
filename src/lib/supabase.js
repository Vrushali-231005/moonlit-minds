import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = Boolean(url && key && !url.includes('YOUR-PROJECT'))
export const supabase = createClient(url || 'http://localhost:54321', key || 'missing-key')

/** Returns data, or throws so the caller can show the message. */
export async function q(promise) {
  const { data, error } = await promise
  if (error) throw new Error(error.message)
  return data
}

/** Supabase returns at most 1000 rows per request, so page through long lists. */
export async function qAll(build) {
  const rows = []
  for (let from = 0; ; from += 1000) {
    const page = await q(build().range(from, from + 999))
    rows.push(...page)
    if (page.length < 1000) return rows
  }
}
