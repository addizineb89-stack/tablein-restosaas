import { NextRequest, NextResponse } from 'next/server'

// POST /api/apify/scrape-tiktok
// Body: { username: "nom_compte_tiktok" }
export async function POST(request: NextRequest) {
  const { username } = await request.json()
  if (!username) return NextResponse.json({ error: 'username requis' }, { status: 400 })

  const token = process.env.APIFY_API_TOKEN
  if (!token) return NextResponse.json({ error: 'APIFY_API_TOKEN manquant' }, { status: 500 })

  const cleanUsername = username.replace('@', '').replace('https://www.tiktok.com/@', '').replace('/', '')

  try {
    const res = await fetch(
      `https://api.apify.com/v2/acts/clockworks~free-tiktok-scraper/run-sync-gets-dataset-items?token=${token}&timeout=90`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profiles: [`https://www.tiktok.com/@${cleanUsername}`],
          resultsPerPage: 15,
          shouldDownloadVideos: false,
          shouldDownloadCovers: true,
        }),
      }
    )

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: `Apify error: ${err}` }, { status: 500 })
    }

    const videos = await res.json()
    if (!videos || videos.length === 0) {
      return NextResponse.json({ error: 'Aucune vidéo trouvée.' }, { status: 404 })
    }

    const profile = videos[0]?.authorMeta?.name ?? cleanUsername
    const bio = videos[0]?.authorMeta?.signature ?? null
    const followers = videos[0]?.authorMeta?.fans ?? null

    const items = videos.slice(0, 12).map((v: {
      covers?: string[]
      text?: string
      diggCount?: number
      playCount?: number
      createTime?: number
    }) => ({
      thumbnail: v.covers?.[0] ?? null,
      description: v.text?.slice(0, 200) ?? null,
      likes: v.diggCount ?? 0,
      views: v.playCount ?? 0,
      date: v.createTime ? new Date(v.createTime * 1000).toISOString() : null,
    }))

    // Extraction Gemini si disponible, sinon fallback regex
    const captions = videos
      .map((v: { text?: string }) => v.text)
      .filter(Boolean)
      .slice(0, 15) as string[]

    let menuSuggestions: { name: string; price: number | null; image_url: string | null }[] = []
    if (process.env.GOOGLE_GEMINI_API_KEY && captions.length > 0) {
      try {
        const geminiRes = await fetch(`${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/api/ai/extract-menu`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ captions, source: 'tiktok' }),
        })
        if (geminiRes.ok) {
          const { items: geminiItems } = await geminiRes.json()
          menuSuggestions = (geminiItems ?? []).map((item: { name: string; price: number; description?: string; category?: string }, i: number) => ({
            name: item.name,
            price: item.price ?? null,
            image_url: videos[i]?.covers?.[0] ?? null,
            description: item.description ?? null,
            category: item.category ?? 'Plats',
          }))
        }
      } catch {
        menuSuggestions = extractMenuFromDescriptions(videos)
      }
    } else {
      menuSuggestions = extractMenuFromDescriptions(videos)
    }

    return NextResponse.json({
      profile,
      bio,
      followers,
      items,
      menuSuggestions,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

function extractMenuFromDescriptions(videos: { text?: string; covers?: string[] }[]): { name: string; price: number | null; image_url: string | null }[] {
  const suggestions: { name: string; price: number | null; image_url: string | null }[] = []
  const seen = new Set<string>()
  const pricePattern = /(\d{2,3})\s*(?:dh|mad|درهم|dhs)/gi

  for (const video of videos) {
    if (!video.text) continue
    const lines = video.text.split('\n').filter(l => l.length > 3 && l.length < 80)
    const priceMatch = video.text.match(pricePattern)
    const price = priceMatch ? parseInt(priceMatch[0].replace(/[^0-9]/g, '')) : null

    for (const line of lines) {
      const clean = line.replace(/#\w+/g, '').replace(/@\w+/g, '').trim()
      if (clean.length < 5 || clean.startsWith('http') || /^[^\w\u0600-\u06FF]+$/.test(clean)) continue
      if (seen.has(clean.toLowerCase())) continue
      seen.add(clean.toLowerCase())
      suggestions.push({ name: clean, price, image_url: video.covers?.[0] ?? null })
      if (suggestions.length >= 10) break
    }
    if (suggestions.length >= 10) break
  }
  return suggestions
}
