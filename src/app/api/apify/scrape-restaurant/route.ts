import { NextRequest, NextResponse } from 'next/server'

// POST /api/apify/scrape-restaurant
// Body: { query: "nom restaurant ville" }
// Retourne les données structurées depuis Google Maps via Apify
export async function POST(request: NextRequest) {
  const { query } = await request.json()
  if (!query) return NextResponse.json({ error: 'query requis' }, { status: 400 })

  const token = process.env.APIFY_API_TOKEN
  if (!token) return NextResponse.json({ error: 'APIFY_API_TOKEN manquant' }, { status: 500 })

  try {
    // Lancer l'acteur Google Maps Scraper en mode synchrone
    const res = await fetch(
      `https://api.apify.com/v2/acts/compass~crawler-google-places/run-sync-gets-dataset-items?token=${token}&timeout=60`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          searchStringsArray: [query],
          maxCrawledPlacesPerSearch: 1,
          language: 'fr',
          includeHistogram: false,
          includeOpeningHours: true,
          includePeopleAlsoSearch: false,
          maxImages: 5,
        }),
      }
    )

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: `Apify error: ${err}` }, { status: 500 })
    }

    const items = await res.json()
    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Aucun résultat trouvé pour cette recherche.' }, { status: 404 })
    }

    const place = items[0]

    // Extraire les données utiles
    const result = {
      name: place.title ?? null,
      description: place.description ?? place.editorialSummary ?? null,
      phone: place.phone ?? null,
      address: place.address ?? null,
      city: extractCity(place.address ?? ''),
      website: place.website ?? null,
      rating: place.totalScore ?? null,
      reviews_count: place.reviewsCount ?? null,
      avg_price_mad: estimatePrice(place.price ?? null),
      cuisine_tags: extractCuisineTags(place.categoryName ?? '', place.categories ?? []),
      image_url: place.imageUrl ?? place.images?.[0]?.imageUrl ?? null,
      cover_url: place.images?.[1]?.imageUrl ?? null,
      opening_hours: place.openingHours ?? null,
      google_maps_url: place.url ?? null,
    }

    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

function extractCity(address: string): string {
  const moroccanCities = ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Fez', 'Tanger', 'Agadir', 'Meknès', 'Meknes', 'Oujda']
  for (const city of moroccanCities) {
    if (address.toLowerCase().includes(city.toLowerCase())) {
      return city === 'Fez' ? 'Fès' : city === 'Meknes' ? 'Meknès' : city
    }
  }
  return 'Casablanca'
}

function estimatePrice(priceLevel: string | null): number | null {
  // Google price levels: $, $$, $$$, $$$$
  const map: Record<string, number> = { '$': 80, '$$': 150, '$$$': 300, '$$$$': 500 }
  if (!priceLevel) return null
  return map[priceLevel] ?? null
}

function extractCuisineTags(categoryName: string, categories: string[]): string[] {
  const all = [categoryName, ...categories].join(' ').toLowerCase()
  const tags: string[] = []
  const mapping: Record<string, string> = {
    'marocain': 'Marocain', 'moroccan': 'Marocain',
    'burger': 'Burger', 'hamburger': 'Burger',
    'pizza': 'Pizza',
    'sushi': 'Sushi', 'japonais': 'Sushi',
    'libanais': 'Libanais', 'lebanese': 'Libanais',
    'français': 'Français', 'french': 'Français',
    'italien': 'Italien', 'italian': 'Italien',
    'mexicain': 'Mexicain', 'mexican': 'Mexicain',
    'végétarien': 'Végétarien', 'vegetarian': 'Végétarien',
    'fast food': 'Fast Food', 'fast-food': 'Fast Food',
  }
  for (const [key, value] of Object.entries(mapping)) {
    if (all.includes(key) && !tags.includes(value)) tags.push(value)
  }
  return tags
}
