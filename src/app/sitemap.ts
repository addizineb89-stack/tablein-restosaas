import { createClient } from '@supabase/supabase-js'
import { MetadataRoute } from 'next'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, updated_at')
    .eq('is_active', true)
    .limit(500)

  const base = 'https://tablein-restosaas.vercel.app'
  const now = new Date()

  const static_pages: MetadataRoute.Sitemap = [
    { url: `${base}/fr`, lastModified: now, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${base}/fr/restaurants`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/fr/pricing`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/ar/restaurants`, lastModified: now, changeFrequency: 'daily', priority: 0.8 },
  ]

  const restaurant_pages: MetadataRoute.Sitemap = (restaurants ?? []).map(r => ({
    url: `${base}/fr/restaurant/${r.id}`,
    lastModified: r.updated_at ? new Date(r.updated_at) : now,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  return [...static_pages, ...restaurant_pages]
}
