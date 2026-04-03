import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Mots-clés → cuisine (pour recherche intelligente)
const KEYWORD_TO_CUISINE: Record<string, string> = {
  couscous: 'Marocain', tagine: 'Marocain', pastilla: 'Marocain', harira: 'Marocain',
  rfissa: 'Marocain', mechoui: 'Marocain', marocain: 'Marocain', moroccan: 'Marocain',
  tajine: 'Marocain', mrouzia: 'Marocain', bastilla: 'Marocain',
  pizza: 'Pizza', pizzeria: 'Pizza',
  burger: 'Burger', hamburger: 'Burger', smash: 'Burger',
  sushi: 'Sushi', ramen: 'Sushi', maki: 'Sushi', japon: 'Sushi',
  asiatique: 'Sushi', chinois: 'Sushi', thaï: 'Sushi',
  libanais: 'Libanais', shawarma: 'Libanais', falafel: 'Libanais', houmous: 'Libanais',
  français: 'Français', french: 'Français', croissant: 'Français',
  poisson: 'Fruits de mer', fruits: 'Fruits de mer', crevettes: 'Fruits de mer',
  fruits_de_mer: 'Fruits de mer', seafood: 'Fruits de mer',
  végétarien: 'Végétarien', vegan: 'Végétarien', salade: 'Végétarien',
  café: 'Café', coffee: 'Café', cafeteria: 'Café',
  fast: 'Fast Food', sandwich: 'Fast Food', panini: 'Fast Food',
}

function detectCuisineFromQuery(q: string): string | null {
  const lower = q.toLowerCase()
  for (const [keyword, cuisine] of Object.entries(KEYWORD_TO_CUISINE)) {
    if (lower.includes(keyword)) return cuisine
  }
  return null
}

// Extract price hints from text: "50 dh", "< 100 mad", "moins de 150"
function extractPriceFromQuery(q: string): { max: number | null; min: number | null } {
  const lower = q.toLowerCase()
  let max: number | null = null
  let min: number | null = null
  const ltMatch = lower.match(/(?:<|moins\s+de|under|max)\s*(\d+)/)
  const gtMatch = lower.match(/(?:>|plus\s+de|over|min)\s*(\d+)/)
  // Standalone "50 dh" or "50 mad"
  const priceMatch = lower.match(/(\d+)\s*(?:dh|mad|dirham)/)
  if (ltMatch) max = Number(ltMatch[1])
  else if (priceMatch && !gtMatch) max = Number(priceMatch[1])
  if (gtMatch) min = Number(gtMatch[1])
  return { max, min }
}

// Remove cuisine keywords and price patterns from query to get meaningful text
function cleanQueryText(q: string): string {
  let cleaned = q.toLowerCase()
  // Remove price patterns
  cleaned = cleaned.replace(/(?:<|>|moins\s+de|plus\s+de|under|over|max|min)\s*\d+/gi, ' ')
  cleaned = cleaned.replace(/\d+\s*(?:dh|mad|dirham)/gi, ' ')
  cleaned = cleaned.replace(/\b\d+\b/g, ' ')
  // Remove cuisine keywords
  for (const keyword of Object.keys(KEYWORD_TO_CUISINE)) {
    cleaned = cleaned.replace(new RegExp('\\b' + keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'gi'), ' ')
  }
  return cleaned.replace(/\s+/g, ' ').trim()
}

// GET /api/search/global?q=couscous&budget_max=100&cuisine=Marocain
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim() || ''
  let budget_max = searchParams.get('budget_max') ? Number(searchParams.get('budget_max')) : null
  let budget_min = searchParams.get('budget_min') ? Number(searchParams.get('budget_min')) : null
  const cuisine = searchParams.get('cuisine') || ''
  const zone = searchParams.get('zone') || ''
  const city = searchParams.get('city') || ''
  const min_rating = searchParams.get('min_rating') ? Number(searchParams.get('min_rating')) : null
  const sort = searchParams.get('sort') || 'rating'

  // Extract price hints from the free-text query
  if (q) {
    const priceHints = extractPriceFromQuery(q)
    if (priceHints.max && !budget_max) budget_max = priceHints.max
    if (priceHints.min && !budget_min) budget_min = priceHints.min
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Cuisine explicite (filtre) ou détectée depuis le texte
  const activeCuisine = (cuisine && cuisine !== 'Tous') ? cuisine : null
  const detectedCuisine = q ? detectCuisineFromQuery(q) : null

  // Meaningful text after stripping cuisine keywords and price hints
  const meaningfulText = cleanQueryText(q)

  // Keywords associated with each cuisine for broader name/description matching
  const CUISINE_KEYWORDS: Record<string, string[]> = {
    'Marocain':     ['marocain', 'moroccan', 'tagine', 'tajine', 'couscous', 'rfissa', 'pastilla'],
    'Burger':       ['burger', 'hamburger', 'smash', 'grill'],
    'Pizza':        ['pizza', 'pizzeria'],
    'Sushi':        ['sushi', 'japanese', 'ramen', 'maki', 'japon'],
    'Asiatique':    ['asiatique', 'chinois', 'asian', 'thaï', 'thai', 'wok'],
    'Fast Food':    ['fast', 'fastfood', 'sandwich', 'panini', 'snack'],
    'Libanais':     ['libanais', 'shawarma', 'falafel', 'houmous', 'liban'],
    'Français':     ['français', 'french', 'brasserie', 'bistro'],
    'Fruits de mer':['fruits de mer', 'seafood', 'poisson', 'crevettes'],
    'Végétarien':   ['végétarien', 'vegan', 'végé'],
    'Café':         ['café', 'coffee', 'cafeteria', 'salon de thé'],
  }

  // -- Recherche restaurants --
  let restoQuery = supabase
    .from('restaurants')
    .select('id, name, description, city, address, cuisine_tags, avg_price_mad, rating, reviews_count, image_url, phone, whatsapp, opening_hours, latitude, longitude')
    .eq('is_active', true)

  if (meaningfulText) {
    // Real search term → match name or description
    if (detectedCuisine && !activeCuisine) {
      restoQuery = restoQuery.or(
        `name.ilike.%${meaningfulText}%,description.ilike.%${meaningfulText}%,cuisine_tags.cs.{"${detectedCuisine}"}`
      )
    } else {
      restoQuery = restoQuery.or(`name.ilike.%${meaningfulText}%,description.ilike.%${meaningfulText}%`)
    }
  }

  // Cuisine filter: match by tag OR by name/description keywords
  // This handles restaurants imported with wrong/generic tags
  if (activeCuisine) {
    const keywords = CUISINE_KEYWORDS[activeCuisine] || []
    const nameConditions = keywords.map(k => `name.ilike.%${k}%`).join(',')
    const tagCondition = `cuisine_tags.cs.{"${activeCuisine}"}`
    const orCondition = nameConditions ? `${tagCondition},${nameConditions}` : tagCondition
    restoQuery = restoQuery.or(orCondition)
  } else if (!meaningfulText && detectedCuisine) {
    // Pure cuisine keyword typed in search box, no explicit filter
    const keywords = CUISINE_KEYWORDS[detectedCuisine] || []
    const nameConditions = keywords.map(k => `name.ilike.%${k}%`).join(',')
    const tagCondition = `cuisine_tags.cs.{"${detectedCuisine}"}`
    const orCondition = nameConditions ? `${tagCondition},${nameConditions}` : tagCondition
    restoQuery = restoQuery.or(orCondition)
  }

  // Filtre budget (inclure restaurants sans prix)
  if (budget_max) {
    restoQuery = restoQuery.or(`avg_price_mad.is.null,avg_price_mad.lte.${budget_max}`)
  }
  if (budget_min) {
    restoQuery = restoQuery.or(`avg_price_mad.is.null,avg_price_mad.gte.${budget_min}`)
  }

  // Filtre ville exacte
  if (city && city !== 'maroc' && city !== 'tout-le-maroc') {
    // Map slug → display name
    const CITY_NAMES: Record<string, string> = {
      casablanca: 'Casablanca', rabat: 'Rabat', marrakech: 'Marrakech',
      tanger: 'Tanger', fes: 'Fès', agadir: 'Agadir', meknes: 'Meknès',
      oujda: 'Oujda', kenitra: 'Kénitra', tetouan: 'Tétouan',
      safi: 'Safi', eljadida: 'El Jadida', essaouira: 'Essaouira',
      nador: 'Nador', benimellal: 'Beni Mellal',
    }
    const cityName = CITY_NAMES[city.toLowerCase()] || city
    restoQuery = restoQuery.ilike('city', `%${cityName}%`)
  }

  // Filtre zone (adresse ou ville)
  if (zone) {
    restoQuery = restoQuery.or(`address.ilike.%${zone}%,city.ilike.%${zone}%`)
  }

  // Filtre note minimum
  if (min_rating) {
    restoQuery = restoQuery.gte('rating', min_rating)
  }

  // Tri
  if (sort === 'price_asc') {
    restoQuery = restoQuery.order('avg_price_mad', { ascending: true, nullsFirst: false })
  } else if (sort === 'price_desc') {
    restoQuery = restoQuery.order('avg_price_mad', { ascending: false, nullsFirst: false })
  } else if (sort === 'newest') {
    restoQuery = restoQuery.order('created_at', { ascending: false })
  } else {
    restoQuery = restoQuery.order('rating', { ascending: false, nullsFirst: false })
  }

  restoQuery = restoQuery.limit(50)

  const searchText = meaningfulText || q  // fallback to original q for dish search

  const [{ data: restaurants }, { data: dishesRaw }] = await Promise.all([
    restoQuery,
    searchText ? supabase
      .from('menu_items')
      .select('id, name, description, price, image_url, category, restaurant_id')
      .eq('is_available', true)
      .or(`name.ilike.%${searchText}%,description.ilike.%${searchText}%,category.ilike.%${searchText}%`)
      .order('price', { ascending: true })
      .limit(30)
    : { data: [] }
  ])

  // Enrichir les plats avec les infos restaurant
  let dishes: unknown[] = []
  if (dishesRaw && dishesRaw.length > 0) {
    const restaurantIds = [...new Set(dishesRaw.map((d: { restaurant_id: string }) => d.restaurant_id))]
    const { data: restos } = await supabase
      .from('restaurants')
      .select('id, name, city, image_url, rating, phone, whatsapp, avg_price_mad')
      .in('id', restaurantIds)
      .eq('is_active', true)

    const restoMap = Object.fromEntries((restos ?? []).map(r => [r.id, r]))
    dishes = dishesRaw
      .filter((d: { restaurant_id: string }) => restoMap[d.restaurant_id])
      .map((d: { restaurant_id: string }) => ({ ...d, restaurants: restoMap[d.restaurant_id] }))
  }

  return NextResponse.json({
    restaurants: restaurants ?? [],
    dishes,
    detected_cuisine: detectedCuisine,
    budget_detected: { max: budget_max, min: budget_min },
  })
}
