import { NextRequest, NextResponse } from 'next/server'

// POST /api/apify/scrape-instagram
// Body: { username: "nom_compte_instagram" }
export async function POST(request: NextRequest) {
  const { username } = await request.json()
  if (!username) return NextResponse.json({ error: 'username requis' }, { status: 400 })

  const token = process.env.APIFY_API_TOKEN
  if (!token) return NextResponse.json({ error: 'APIFY_API_TOKEN manquant' }, { status: 500 })

  const cleanUsername = username.replace('@', '').replace('https://www.instagram.com/', '').replace('/', '')

  try {
    const res = await fetch(
      `https://api.apify.com/v2/acts/apify~instagram-scraper/run-sync-gets-dataset-items?token=${token}&timeout=90`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directUrls: [`https://www.instagram.com/${cleanUsername}/`],
          resultsType: 'posts',
          resultsLimit: 20,
          addParentData: true,
        }),
      }
    )

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: `Apify error: ${err}` }, { status: 500 })
    }

    const posts = await res.json()
    if (!posts || posts.length === 0) {
      return NextResponse.json({ error: 'Aucun post trouvé.' }, { status: 404 })
    }

    // Extraire les données utiles pour un restaurant
    const profile = posts[0]?.ownerFullName ?? cleanUsername
    const bio = posts[0]?.ownerBiography ?? null

    const images = posts
      .filter((p: { displayUrl?: string; videoUrl?: string }) => p.displayUrl)
      .slice(0, 12)
      .map((p: {
        displayUrl?: string
        caption?: string
        likesCount?: number
        commentsCount?: number
        timestamp?: string
      }) => ({
        url: p.displayUrl,
        caption: p.caption?.slice(0, 200) ?? null,
        likes: p.likesCount ?? 0,
        comments: p.commentsCount ?? 0,
        timestamp: p.timestamp ?? null,
      }))

    // Extraire les captions pour Gemini
    const captions = posts
      .map((p: { caption?: string }) => p.caption)
      .filter(Boolean)
      .slice(0, 15) as string[]

    // Extraction Gemini si disponible, sinon fallback regex
    let menuSuggestions: { name: string; price: number | null; image_url: string | null }[] = []
    if (process.env.GOOGLE_GEMINI_API_KEY && captions.length > 0) {
      try {
        const geminiRes = await fetch(`${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/api/ai/extract-menu`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ captions, source: 'instagram' }),
        })
        if (geminiRes.ok) {
          const { items } = await geminiRes.json()
          menuSuggestions = (items ?? []).map((item: { name: string; price: number; image_url?: string | null }, i: number) => ({
            name: item.name,
            price: item.price ?? null,
            image_url: images[i]?.url ?? null,
            description: (item as { description?: string }).description ?? null,
            category: (item as { category?: string }).category ?? 'Plats',
          }))
        }
      } catch {
        menuSuggestions = extractMenuFromCaptions(posts)
      }
    } else {
      menuSuggestions = extractMenuFromCaptions(posts)
    }

    return NextResponse.json({
      profile,
      bio,
      images,
      menuSuggestions,
      totalPosts: posts.length,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

function extractMenuFromCaptions(posts: { caption?: string }[]): { name: string; price: number | null; image_url: string | null }[] {
  const suggestions: { name: string; price: number | null; image_url: string | null }[] = []
  const seen = new Set<string>()

  // Patterns pour détecter prix en MAD
  const pricePattern = /(\d{2,3})\s*(?:dh|mad|درهم|dhs)/gi

  for (const post of posts as { caption?: string; displayUrl?: string }[]) {
    if (!post.caption) continue

    const lines = post.caption.split('\n').filter(l => l.length > 3 && l.length < 80)
    const priceMatch = post.caption.match(pricePattern)
    const price = priceMatch ? parseInt(priceMatch[0].replace(/[^0-9]/g, '')) : null

    for (const line of lines) {
      // Ignorer les hashtags, mentions, emojis seuls
      const clean = line.replace(/#\w+/g, '').replace(/@\w+/g, '').trim()
      if (clean.length < 5 || clean.startsWith('http') || /^[^\w\u0600-\u06FF]+$/.test(clean)) continue
      if (seen.has(clean.toLowerCase())) continue

      seen.add(clean.toLowerCase())
      suggestions.push({
        name: clean,
        price,
        image_url: (post as { displayUrl?: string }).displayUrl ?? null,
      })

      if (suggestions.length >= 10) break
    }
    if (suggestions.length >= 10) break
  }

  return suggestions
}
