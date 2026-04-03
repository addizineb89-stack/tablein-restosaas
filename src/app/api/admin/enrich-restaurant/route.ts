import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=`

// Price estimates by cuisine when not found in Google Maps
const PRICE_ESTIMATES: Record<string, number> = {
  'Marocain': 90, 'Burger': 70, 'Pizza': 70, 'Sushi': 200,
  'Asiatique': 100, 'Fast Food': 45, 'Libanais': 100,
  'Français': 200, 'Fruits de mer': 150, 'Végétarien': 80, 'Café': 35,
  'Restaurant': 100,
}

const CUISINE_MAP: Record<string, string> = {
  'moroccan': 'Marocain', 'marocain': 'Marocain', 'moroccan restaurant': 'Marocain',
  'burger': 'Burger', 'hamburger': 'Burger', 'american': 'Burger',
  'pizza': 'Pizza', 'pizzeria': 'Pizza', 'italian': 'Pizza',
  'sushi': 'Sushi', 'japanese': 'Sushi', 'ramen': 'Sushi',
  'chinese': 'Asiatique', 'asian': 'Asiatique', 'thai': 'Asiatique', 'wok': 'Asiatique',
  'french': 'Français', 'brasserie': 'Français', 'bistro': 'Français',
  'lebanese': 'Libanais', 'shawarma': 'Libanais', 'falafel': 'Libanais',
  'seafood': 'Fruits de mer', 'fish': 'Fruits de mer',
  'vegetarian': 'Végétarien', 'vegan': 'Végétarien',
  'fast food': 'Fast Food', 'sandwich': 'Fast Food', 'snack': 'Fast Food',
  'café': 'Café', 'coffee': 'Café', 'tea': 'Café', 'cafe': 'Café',
  'indian': 'Indien', 'curry': 'Indien',
  'turkish': 'Turc', 'kebab': 'Turc',
  'spanish': 'Espagnol', 'tapas': 'Espagnol',
  'grill': 'Grill', 'steakhouse': 'Grill', 'bbq': 'Grill',
}

function mapCategories(cats: string[]): string[] {
  const result: string[] = []
  for (const c of cats) {
    const m = CUISINE_MAP[c.toLowerCase()]
    if (m && !result.includes(m)) result.push(m)
  }
  return result.length ? result : ['Restaurant']
}

function parseOpeningHours(raw: { day: string; hours: string }[]): { day: string; open: string; close: string }[] {
  if (!raw?.length) return []
  return raw.map(h => {
    const parts = h.hours.split('–')
    return { day: h.day, open: parts[0]?.trim() || '', close: parts[1]?.trim() || '' }
  }).filter(h => h.open && h.close)
}

// Apify sync search for a single restaurant
async function apifySearchRestaurant(name: string, city: string, token: string) {
  try {
    const res = await fetch(
      `https://api.apify.com/v2/acts/compass~crawler-google-places/run-sync-get-dataset-items?token=${token}&timeout=45`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          searchStringsArray: [`${name} ${city}`],
          locationQuery: `${city}, Morocco`,
          maxCrawledPlacesPerSearch: 1,
          maxImages: 5,
          language: 'fr',
          additionalInfo: false,
          exportPlaceUrls: false,
          includeOpeningHours: true,
          includeHistogram: false,
          includePeopleAlsoSearch: false,
          scrapeReviews: false,
        }),
      }
    )
    if (!res.ok) return null
    const items = await res.json()
    return items?.[0] ?? null
  } catch {
    return null
  }
}

// Gemini: generate description + detect/fix cuisine_tags
async function geminiEnrich(name: string, city: string, address: string | null, currentTags: string[], apiKey: string): Promise<{
  description: string | null
  cuisine_tags: string[] | null
}> {
  try {
    const prompt = `Tu es un expert en restaurants marocains.
Pour le restaurant suivant :
- Nom : "${name}"
- Ville : "${city}"${address ? `\n- Adresse : "${address}"` : ''}
- Tags actuels : ${JSON.stringify(currentTags)}

Réponds en JSON avec ces deux champs :
{
  "description": "une description courte et attrayante en français (2-3 phrases max, décris le type de cuisine et l'ambiance), ou null si tu n'as pas assez d'infos",
  "cuisine_tags": ["tag1", "tag2"] // choisir parmi : Marocain, Burger, Pizza, Sushi, Asiatique, Fast Food, Libanais, Français, Fruits de mer, Végétarien, Café, Indien, Turc, Grill, Restaurant
}

Règles :
- Si le nom contient "burger", "grill", "smash" → Burger
- Si le nom contient "pizza", "pizzeria" → Pizza
- Si le nom contient "sushi", "japan" → Sushi
- Si le nom contient "india", "curry" → Indien
- Si le nom contient "shawarma", "liban", "falafel" → Libanais
- Si les tags actuels sont déjà corrects, garde-les
- Ne mets qu'un maximum de 2 tags

Réponds UNIQUEMENT avec le JSON, rien d'autre.`

    const res = await fetch(GEMINI_URL + apiKey, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 200 },
      }),
    })
    if (!res.ok) return { description: null, cuisine_tags: null }
    const data = await res.json()
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
    const json = JSON.parse(text)
    return {
      description: json.description || null,
      cuisine_tags: Array.isArray(json.cuisine_tags) && json.cuisine_tags.length ? json.cuisine_tags : null,
    }
  } catch {
    return { description: null, cuisine_tags: null }
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { secret, action } = body

  if (secret?.trim() !== process.env.ADMIN_SECRET?.trim()) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const APIFY_TOKEN = process.env.APIFY_API_TOKEN
  const GEMINI_KEY = process.env.GOOGLE_GEMINI_API_KEY

  // ── LIST: restaurants with missing data ──────────────────────────────────
  if (action === 'list') {
    const { limit = 100 } = body
    const { data: restaurants, error } = await supabase
      .from('restaurants')
      .select('id, name, city, address, description, image_url, phone, avg_price_mad, rating, cuisine_tags, reviews_count')
      .eq('is_active', true)
      .order('rating', { ascending: false, nullsFirst: false })
      .limit(limit)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    type RestaurantRow = {
      id: string; name: string; city: string; address: string | null;
      description: string | null; image_url: string | null; phone: string | null;
      avg_price_mad: number | null; rating: number; cuisine_tags: string[];
      reviews_count: number;
    }

    const scored = (restaurants as RestaurantRow[]).map(r => {
      let score = 0
      if (r.image_url) score++
      if (r.description) score++
      if (r.phone) score++
      if (r.avg_price_mad) score++
      if (r.rating > 0) score++
      if (r.cuisine_tags?.length && !r.cuisine_tags.includes('Restaurant')) score++
      const missing = []
      if (!r.image_url) missing.push('photo')
      if (!r.description) missing.push('description')
      if (!r.phone) missing.push('téléphone')
      if (!r.avg_price_mad) missing.push('prix')
      if (!r.rating || r.rating === 0) missing.push('note')
      if (!r.cuisine_tags?.length || r.cuisine_tags.includes('Restaurant')) missing.push('cuisine')
      return { ...r, completeness: score, missing }
    })

    scored.sort((a, b) => a.completeness - b.completeness)

    const stats = {
      total: scored.length,
      noPhoto: scored.filter(r => !r.image_url).length,
      noDescription: scored.filter(r => !r.description).length,
      noPhone: scored.filter(r => !r.phone).length,
      noPrice: scored.filter(r => !r.avg_price_mad).length,
      noRating: scored.filter(r => !r.rating || r.rating === 0).length,
      genericCuisine: scored.filter(r => !r.cuisine_tags?.length || r.cuisine_tags.includes('Restaurant')).length,
    }

    return NextResponse.json({ restaurants: scored, stats })
  }

  // ── ENRICH ONE restaurant ────────────────────────────────────────────────
  if (action === 'enrich') {
    const { restaurantId } = body

    // Get current restaurant data
    const { data: resto } = await supabase
      .from('restaurants')
      .select('id, name, city, address, description, image_url, cover_url, phone, avg_price_mad, rating, reviews_count, cuisine_tags')
      .eq('id', restaurantId)
      .single()

    if (!resto) return NextResponse.json({ error: 'Restaurant introuvable' }, { status: 404 })

    const updates: Record<string, unknown> = {}
    const sources: string[] = []

    // ── Step 1: Apify Google Maps search ──
    let apifyData = null
    if (APIFY_TOKEN) {
      apifyData = await apifySearchRestaurant(resto.name, resto.city || 'Casablanca', APIFY_TOKEN)
    }

    if (apifyData) {
      // Photo
      if (!resto.image_url) {
        const img = (apifyData.imageUrls || [])[0] || apifyData.image || null
        if (img) { updates.image_url = img; sources.push('photo') }
      }
      // Cover (second photo)
      if (!resto.cover_url) {
        const cover = (apifyData.imageUrls || [])[1] || null
        if (cover) { updates.cover_url = cover; sources.push('cover') }
      }
      // Phone
      if (!resto.phone) {
        const phone = apifyData.phoneUnformatted || apifyData.phone || null
        if (phone) { updates.phone = phone; sources.push('téléphone') }
      }
      // Rating
      if (!resto.rating || resto.rating === 0) {
        const rating = apifyData.totalScore ? Math.round(apifyData.totalScore * 10) / 10 : null
        if (rating) { updates.rating = rating; sources.push('note') }
      }
      // Reviews count
      if (!resto.reviews_count) {
        if (apifyData.reviewsCount) { updates.reviews_count = apifyData.reviewsCount; sources.push('avis') }
      }
      // Price
      if (!resto.avg_price_mad) {
        const priceStr = apifyData.price || ''
        const nums = priceStr.match(/\d+/g)
        if (nums?.length === 2) { updates.avg_price_mad = Math.round((Number(nums[0]) + Number(nums[1])) / 2); sources.push('prix Maps') }
        else if (nums?.length === 1) { updates.avg_price_mad = Number(nums[0]); sources.push('prix Maps') }
      }
      // Cuisine tags from Google categories
      const hasBadTags = !resto.cuisine_tags?.length || resto.cuisine_tags.includes('Restaurant')
      if (hasBadTags && (apifyData.categories?.length || apifyData.categoryName)) {
        const cats = apifyData.categories || (apifyData.categoryName ? [apifyData.categoryName] : [])
        const mapped = mapCategories(cats)
        if (mapped.length && !mapped.includes('Restaurant')) {
          updates.cuisine_tags = mapped
          sources.push('cuisine Maps')
        }
      }
      // Opening hours
      if (apifyData.openingHours?.length) {
        updates.opening_hours = parseOpeningHours(apifyData.openingHours)
        sources.push('horaires')
      }
      // Coordinates
      if (apifyData.location?.lat && !resto.address) {
        updates.latitude = apifyData.location.lat
        updates.longitude = apifyData.location.lng
      }
    }

    // ── Step 2: Gemini AI enrichment ──
    const stillNeedsDescription = !resto.description
    const stillNeedsCuisine = !updates.cuisine_tags &&
      (!resto.cuisine_tags?.length || resto.cuisine_tags.includes('Restaurant'))

    if (GEMINI_KEY && (stillNeedsDescription || stillNeedsCuisine)) {
      const geminiResult = await geminiEnrich(
        resto.name, resto.city || 'Casablanca', resto.address,
        (updates.cuisine_tags as string[]) || resto.cuisine_tags || [],
        GEMINI_KEY
      )
      if (geminiResult.description && stillNeedsDescription) {
        updates.description = geminiResult.description
        sources.push('description AI')
      }
      if (geminiResult.cuisine_tags && stillNeedsCuisine) {
        updates.cuisine_tags = geminiResult.cuisine_tags
        sources.push('cuisine AI')
      }
    }

    // ── Step 3: Price estimation if still missing ──
    if (!resto.avg_price_mad && !updates.avg_price_mad) {
      const tags = (updates.cuisine_tags as string[]) || resto.cuisine_tags || []
      const estimate = tags.reduce((p: number | null, t: string) => p ?? PRICE_ESTIMATES[t] ?? null, null)
      if (estimate) { updates.avg_price_mad = estimate; sources.push('prix estimé') }
    }

    // ── Save if anything changed ──
    if (Object.keys(updates).length > 0) {
      updates.updated_at = new Date().toISOString()
      const { error } = await supabase
        .from('restaurants')
        .update(updates)
        .eq('id', restaurantId)
      if (error) return NextResponse.json({ error: error.message, sources }, { status: 500 })
    }

    return NextResponse.json({
      restaurantId,
      name: resto.name,
      updated: Object.keys(updates).filter(k => k !== 'updated_at').length,
      sources,
      changes: Object.keys(updates).filter(k => k !== 'updated_at'),
    })
  }

  return NextResponse.json({ error: 'Action invalide' }, { status: 400 })
}
