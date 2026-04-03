import { NextRequest, NextResponse } from 'next/server'

const GMAPS_ACTOR = 'compass~crawler-google-places'
const INSTAGRAM_ACTOR = 'apify~instagram-scraper'
const TIKTOK_ACTOR = 'clockworks~tiktok-scraper'

function mapCategories(categories: string[]): string[] {
  const MAP: Record<string, string> = {
    'moroccan': 'Marocain', 'marocain': 'Marocain', 'moroccan restaurant': 'Marocain',
    'burger': 'Burger', 'burger restaurant': 'Burger', 'hamburger': 'Burger',
    'pizza': 'Pizza', 'pizza restaurant': 'Pizza', 'pizzeria': 'Pizza',
    'sushi': 'Sushi', 'japanese': 'Sushi', 'japanese restaurant': 'Sushi',
    'chinese': 'Asiatique', 'asian': 'Asiatique', 'thai': 'Asiatique',
    'french': 'Français', 'french restaurant': 'Français',
    'lebanese': 'Libanais', 'lebanese restaurant': 'Libanais',
    'seafood': 'Fruits de mer', 'seafood restaurant': 'Fruits de mer',
    'vegetarian': 'Végétarien', 'vegan': 'Végétarien',
    'fast food': 'Fast Food', 'fast food restaurant': 'Fast Food',
    'café': 'Café', 'coffee shop': 'Café', 'cafe': 'Café',
    'sandwich shop': 'Fast Food',
  }
  const result: string[] = []
  for (const cat of categories) {
    const m = MAP[cat.toLowerCase()]
    if (m && !result.includes(m)) result.push(m)
  }
  return result.length > 0 ? result : ['Restaurant']
}

function parsePrice(priceStr?: string): number | null {
  if (!priceStr) return null
  // "50–100 MAD" → 75 (average), "< 50 MAD" → 40, "> 200 MAD" → 250
  const nums = priceStr.match(/\d+/g)
  if (!nums) return null
  if (nums.length === 2) return Math.round((Number(nums[0]) + Number(nums[1])) / 2)
  if (nums.length === 1) return Number(nums[0])
  return null
}

function makeSlug(name: string): string {
  return name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    + '-' + Math.random().toString(36).slice(2, 6)
}

// Get dataset item count via dataset info endpoint
async function getDatasetCount(datasetId: string, token: string): Promise<number> {
  try {
    const res = await fetch(`https://api.apify.com/v2/datasets/${datasetId}?token=${token}`)
    const data = await res.json()
    return data?.data?.itemCount ?? 0
  } catch {
    return 0
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { secret, action } = body

  if (secret?.trim() !== process.env.ADMIN_SECRET?.trim()) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const TOKEN = process.env.APIFY_API_TOKEN
  if (!TOKEN) {
    return NextResponse.json({ error: 'APIFY_API_TOKEN non configuré' }, { status: 500 })
  }

  // ── START GOOGLE MAPS ──────────────────────────────────────────────────────
  if (action === 'start') {
    const { queries } = body as { queries: string[] }

    const res = await fetch(
      `https://api.apify.com/v2/acts/${GMAPS_ACTOR}/runs?token=${TOKEN}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          searchStringsArray: queries,
          locationQuery: 'Casablanca, Morocco',
          maxCrawledPlacesPerSearch: 80,
          language: 'fr',
          maxImages: 3,            // Vraies photos Google Maps
          additionalInfo: false,
          exportPlaceUrls: false,
          includeOpeningHours: true,
          includeHistogram: false,
          includePeopleAlsoSearch: false,
          scrapeReviews: false,
          scrapeDirectories: false,
        }),
      }
    )

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: err }, { status: res.status })
    }

    const data = await res.json()
    return NextResponse.json({
      runId: data?.data?.id,
      datasetId: data?.data?.defaultDatasetId,
    })
  }

  // ── START INSTAGRAM ────────────────────────────────────────────────────────
  if (action === 'start-instagram') {
    const { handles } = body as { handles: string[] }

    const res = await fetch(
      `https://api.apify.com/v2/acts/${INSTAGRAM_ACTOR}/runs?token=${TOKEN}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directUrls: handles.map(h => `https://www.instagram.com/${h}/`),
          resultsType: 'posts',
          resultsLimit: 12,
          addParentData: true,
        }),
      }
    )

    if (!res.ok) return NextResponse.json({ error: await res.text() }, { status: res.status })
    const data = await res.json()
    return NextResponse.json({ runId: data?.data?.id, datasetId: data?.data?.defaultDatasetId })
  }

  // ── START TIKTOK ───────────────────────────────────────────────────────────
  if (action === 'start-tiktok') {
    const { handles } = body as { handles: string[] }

    const res = await fetch(
      `https://api.apify.com/v2/acts/${TIKTOK_ACTOR}/runs?token=${TOKEN}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profiles: handles,
          resultsPerPage: 10,
          shouldDownloadVideos: false,
          shouldDownloadCovers: true,
        }),
      }
    )

    if (!res.ok) return NextResponse.json({ error: await res.text() }, { status: res.status })
    const data = await res.json()
    return NextResponse.json({ runId: data?.data?.id, datasetId: data?.data?.defaultDatasetId })
  }

  // ── STATUS ─────────────────────────────────────────────────────────────────
  if (action === 'status') {
    const { runId, datasetId } = body as { runId: string; datasetId?: string }
    const res = await fetch(`https://api.apify.com/v2/actor-runs/${runId}?token=${TOKEN}`)
    const data = await res.json()
    const run = data?.data

    // Use dataset info for accurate count
    const did = datasetId || run?.defaultDatasetId
    const itemCount = did ? await getDatasetCount(did, TOKEN) : 0

    return NextResponse.json({
      status: run?.status,
      datasetId: run?.defaultDatasetId,
      itemCount,
    })
  }

  // ── FETCH GOOGLE MAPS ──────────────────────────────────────────────────────
  if (action === 'fetch') {
    const { datasetId, offset = 0, limit = 100 } = body as {
      datasetId: string; offset?: number; limit?: number
    }

    const res = await fetch(
      `https://api.apify.com/v2/datasets/${datasetId}/items?token=${TOKEN}&offset=${offset}&limit=${limit}&clean=true`
    )

    if (!res.ok) return NextResponse.json({ error: 'Erreur dataset' }, { status: 500 })

    const items = await res.json()

    type ApifyPlace = {
      title?: string; description?: string; phone?: string; phoneUnformatted?: string
      website?: string; address?: string; street?: string; city?: string
      price?: string; totalScore?: number; reviewsCount?: number
      imageUrls?: string[]; categories?: string[]; categoryName?: string
      location?: { lat: number; lng: number }; placeId?: string
      openingHours?: { day: string; hours: string }[]
      permanentlyClosed?: boolean; temporarilyClosed?: boolean
    }

    const restaurants = (items as ApifyPlace[])
      .filter(p => p.title && p.title.length > 1 && !p.permanentlyClosed && !p.temporarilyClosed)
      .map(p => {
        const cats = p.categories || (p.categoryName ? [p.categoryName] : [])
        // Parse opening hours
        const opening_hours = (p.openingHours || [])
          .map((h: { day: string; hours: string }) => {
            const parts = h.hours.split('–')
            return { day: h.day, open: parts[0]?.trim() || '', close: parts[1]?.trim() || '' }
          })
          .filter((h: { open: string; close: string }) => h.open && h.close)
        return {
          name: p.title!,
          slug: makeSlug(p.title!),
          description: p.description || null,
          phone: p.phoneUnformatted || p.phone || null,
          address: p.street || (p.address?.split(',')[0]?.trim()) || null,
          city: p.city || 'Casablanca',
          cuisine_tags: mapCategories(cats),
          avg_price_mad: parsePrice(p.price),
          rating: p.totalScore ? Math.round(p.totalScore * 10) / 10 : null,
          reviews_count: p.reviewsCount || 0,
          image_url: (p.imageUrls || [])[0] || null,
          cover_url: (p.imageUrls || [])[1] || null,
          latitude: p.location?.lat || null,
          longitude: p.location?.lng || null,
          opening_hours: opening_hours.length ? opening_hours : null,
          is_active: true,
        }
      })

    return NextResponse.json({ restaurants, total: restaurants.length })
  }

  // ── FETCH INSTAGRAM posts ──────────────────────────────────────────────────
  if (action === 'fetch-instagram') {
    const { datasetId } = body as { datasetId: string }
    const res = await fetch(
      `https://api.apify.com/v2/datasets/${datasetId}/items?token=${TOKEN}&limit=200&clean=true`
    )
    if (!res.ok) return NextResponse.json({ posts: [] })
    const items = await res.json()

    type InstaPost = {
      displayUrl?: string; imageUrl?: string; caption?: string
      likesCount?: number; timestamp?: string
      ownerUsername?: string; ownerFullName?: string
    }

    const posts = (items as InstaPost[]).map(p => ({
      imageUrl: p.displayUrl || p.imageUrl || null,
      caption: p.caption?.slice(0, 200) || null,
      likes: p.likesCount || 0,
      date: p.timestamp || null,
      account: p.ownerUsername || null,
    })).filter(p => p.imageUrl)

    return NextResponse.json({ posts })
  }

  // ── FETCH TIKTOK covers ────────────────────────────────────────────────────
  if (action === 'fetch-tiktok') {
    const { datasetId } = body as { datasetId: string }
    const res = await fetch(
      `https://api.apify.com/v2/datasets/${datasetId}/items?token=${TOKEN}&limit=100&clean=true`
    )
    if (!res.ok) return NextResponse.json({ videos: [] })
    const items = await res.json()

    type TikTokVideo = {
      coverUrl?: string; text?: string; diggCount?: number
      authorMeta?: { name?: string }
    }

    const videos = (items as TikTokVideo[]).map(v => ({
      coverUrl: v.coverUrl || null,
      caption: v.text?.slice(0, 200) || null,
      likes: v.diggCount || 0,
      account: v.authorMeta?.name || null,
    })).filter(v => v.coverUrl)

    return NextResponse.json({ videos })
  }

  return NextResponse.json({ error: 'Action invalide' }, { status: 400 })
}
