import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// POST /api/admin/bulk-import
// Body: { secret, action: 'start'|'save', query?, max?, runId? }
export async function POST(request: NextRequest) {
  const body = await request.json()
  const { secret, action, query, max, runId } = body

  if (secret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const token = process.env.APIFY_API_TOKEN
  if (!token) return NextResponse.json({ error: 'APIFY_API_TOKEN manquant' }, { status: 500 })

  // ── STEP 1: Démarrer le job Apify ──
  if (action === 'start') {
    const searchQuery = query || 'restaurants Casablanca Maroc'
    const maxResults = max || 50

    const res = await fetch(
      `https://api.apify.com/v2/acts/compass~crawler-google-places/runs?token=${token}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          searchStringsArray: [searchQuery],
          maxCrawledPlacesPerSearch: maxResults,
          language: 'fr',
          includeHistogram: false,
          includeOpeningHours: false,
          includePeopleAlsoSearch: false,
          maxImages: 3,
        }),
      }
    )

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: `Apify error: ${err}` }, { status: 500 })
    }

    const data = await res.json()
    return NextResponse.json({
      runId: data.data?.id,
      status: data.data?.status,
      message: `Job démarré. RunId: ${data.data?.id}`,
    })
  }

  // ── STEP 2: Récupérer les résultats et sauvegarder ──
  if (action === 'save') {
    if (!runId) return NextResponse.json({ error: 'runId requis' }, { status: 400 })

    // Vérifier le statut du run
    const statusRes = await fetch(
      `https://api.apify.com/v2/actor-runs/${runId}?token=${token}`
    )
    const statusData = await statusRes.json()
    const runStatus = statusData.data?.status

    if (runStatus !== 'SUCCEEDED') {
      return NextResponse.json({
        status: runStatus,
        message: runStatus === 'RUNNING' ? 'Job encore en cours...' : `Statut: ${runStatus}`,
      })
    }

    // Récupérer les résultats du dataset
    const datasetId = statusData.data?.defaultDatasetId
    const itemsRes = await fetch(
      `https://api.apify.com/v2/datasets/${datasetId}/items?token=${token}&format=json`
    )
    const items = await itemsRes.json()

    if (!items || items.length === 0) {
      return NextResponse.json({ message: 'Aucun résultat', count: 0 })
    }

    // Sauvegarder dans Supabase avec le service role (bypass RLS)
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Créer un owner "plateforme" si nécessaire
    const PLATFORM_OWNER_ID = '00000000-0000-0000-0000-000000000001'
    await supabase.from('profiles').upsert({
      id: PLATFORM_OWNER_ID,
      full_name: 'Tablein Platform',
      email: 'platform@tablein.ma',
    }, { onConflict: 'id' })

    let imported = 0
    let skipped = 0
    const errors: string[] = []

    for (const place of items) {
      try {
        // Ignorer si ce n'est pas un restaurant
        const category = (place.categoryName ?? '').toLowerCase()
        const isRestaurant = category.includes('restaurant') ||
          category.includes('café') || category.includes('cafe') ||
          category.includes('brasserie') || category.includes('fast food') ||
          category.includes('pizzeria') || category.includes('burger') ||
          category.includes('snack') || category.includes('traiteur') ||
          category.includes('patisserie') || category.includes('pâtisserie')

        if (!isRestaurant) { skipped++; continue }

        const name = place.title?.trim()
        if (!name) { skipped++; continue }

        // Générer slug unique
        const slug = name.toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
          + '-' + Math.random().toString(36).slice(2, 5)

        const restaurant = {
          owner_id: PLATFORM_OWNER_ID,
          name,
          slug,
          description: place.description ?? place.editorialSummary ?? null,
          phone: place.phone ?? null,
          address: place.address ?? null,
          city: extractCity(place.address ?? ''),
          cuisine_tags: extractCuisineTags(place.categoryName ?? '', place.categories ?? []),
          avg_price_mad: estimatePrice(place.price ?? null),
          rating: place.totalScore ? Math.min(5, place.totalScore) : null,
          reviews_count: place.reviewsCount ?? 0,
          image_url: place.imageUrl ?? place.images?.[0]?.imageUrl ?? null,
          cover_url: place.images?.[1]?.imageUrl ?? null,
          latitude: place.location?.lat ?? null,
          longitude: place.location?.lng ?? null,
          is_active: true,
          is_verified: false,
        }

        const { error } = await supabase
          .from('restaurants')
          .upsert(restaurant, { onConflict: 'slug', ignoreDuplicates: true })

        if (error) errors.push(`${name}: ${error.message}`)
        else imported++

      } catch (e) {
        errors.push(String(e))
      }
    }

    return NextResponse.json({
      total: items.length,
      imported,
      skipped,
      errors: errors.slice(0, 5),
      message: `${imported} restaurants importés sur ${items.length}`,
    })
  }

  return NextResponse.json({ error: 'action invalide' }, { status: 400 })
}

function extractCity(address: string): string {
  const cities = ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Fez', 'Tanger', 'Agadir', 'Meknès']
  for (const city of cities) {
    if (address.toLowerCase().includes(city.toLowerCase())) return city
  }
  return 'Casablanca'
}

function estimatePrice(priceLevel: string | null): number | null {
  const map: Record<string, number> = { '$': 80, '$$': 150, '$$$': 300, '$$$$': 500 }
  return priceLevel ? (map[priceLevel] ?? null) : null
}

function extractCuisineTags(categoryName: string, categories: string[]): string[] {
  const all = [categoryName, ...categories].join(' ').toLowerCase()
  const tags: string[] = []
  const mapping: Record<string, string> = {
    'marocain': 'Marocain', 'moroccan': 'Marocain',
    'burger': 'Burger', 'hamburger': 'Burger',
    'pizza': 'Pizza', 'pizzeria': 'Pizza',
    'sushi': 'Sushi', 'japonais': 'Sushi',
    'libanais': 'Libanais', 'lebanese': 'Libanais',
    'français': 'Français', 'french': 'Français',
    'fast food': 'Fast Food', 'fast-food': 'Fast Food',
    'végétarien': 'Végétarien', 'seafood': 'Fruits de mer',
    'fruits de mer': 'Fruits de mer',
  }
  for (const [key, value] of Object.entries(mapping)) {
    if (all.includes(key) && !tags.includes(value)) tags.push(value)
  }
  if (tags.length === 0) tags.push('Marocain')
  return tags
}
