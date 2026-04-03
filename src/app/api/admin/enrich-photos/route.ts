import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Recherche une photo Google Maps via Apify pour un restaurant par son nom
async function findPhotosForRestaurant(name: string, city: string, token: string): Promise<{ image_url: string | null; cover_url: string | null }> {
  try {
    const res = await fetch(
      `https://api.apify.com/v2/acts/compass~crawler-google-places/run-sync-get-dataset-items?token=${token}&timeout=30`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          searchStringsArray: [`${name} ${city}`],
          locationQuery: `${city}, Morocco`,
          maxCrawledPlacesPerSearch: 1,
          maxImages: 3,
          language: 'fr',
          additionalInfo: false,
          exportPlaceUrls: false,
          includeOpeningHours: false,
          includeHistogram: false,
          includePeopleAlsoSearch: false,
          scrapeReviews: false,
        }),
      }
    )
    if (!res.ok) return { image_url: null, cover_url: null }
    const items = await res.json()
    const place = items?.[0]
    if (!place) return { image_url: null, cover_url: null }
    const urls: string[] = place.imageUrls || (place.image ? [place.image] : [])
    return {
      image_url: urls[0] || null,
      cover_url: urls[1] || null,
    }
  } catch {
    return { image_url: null, cover_url: null }
  }
}

export async function POST(request: NextRequest) {
  const { secret, limit = 20 } = await request.json()

  if (secret?.trim() !== process.env.ADMIN_SECRET?.trim()) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const TOKEN = process.env.APIFY_API_TOKEN
  if (!TOKEN) return NextResponse.json({ error: 'APIFY_API_TOKEN manquant' }, { status: 500 })

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupérer les restaurants sans photo
  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, name, city')
    .is('image_url', null)
    .eq('is_active', true)
    .limit(limit)

  if (!restaurants?.length) {
    return NextResponse.json({ updated: 0, message: 'Tous les restaurants ont déjà une photo' })
  }

  let updated = 0
  const results: { name: string; photo: string | null }[] = []

  for (const resto of restaurants) {
    const photos = await findPhotosForRestaurant(resto.name, resto.city || 'Casablanca', TOKEN)
    if (photos.image_url) {
      const update: Record<string, string> = { image_url: photos.image_url }
      if (photos.cover_url) update.cover_url = photos.cover_url
      await supabase
        .from('restaurants')
        .update(update)
        .eq('id', resto.id)
      updated++
    }
    results.push({ name: resto.name, photo: photos.image_url })
    await new Promise(r => setTimeout(r, 300))
  }

  return NextResponse.json({ updated, total: restaurants.length, results })
}
