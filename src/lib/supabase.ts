import { createBrowserClient } from '@supabase/ssr'

// Client côté navigateur (components 'use client')
// Note: supabase-js 2.99+ ne supporte pas les génériques Database via from(),
// utiliser des assertions de type locales dans les composants.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

// Singleton pour le code existant
export const supabase = createClient()
