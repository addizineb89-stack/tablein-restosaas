import { NextRequest, NextResponse } from 'next/server'

const ADMIN_SECRET = process.env.ADMIN_SECRET ?? 'admin1234'
const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

// Scrapes Google Maps then seeds the restaurant
export async function POST(request: NextRequest) {
  const { secret, query, city = 'Casablanca' } = await request.json()

  if (secret !== ADMIN_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const token = process.env.APIFY_API_TOKEN
  if (!token) return NextResponse.json({ error: 'APIFY_API_TOKEN manquant' }, { status: 500 })

  // Scrape Google Maps
  try {
    const scrapeRes = await fetch(
      `${BASE_URL}/api/apify/scrape-restaurant`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
      }
    )

    const scraped = await scrapeRes.json()
    if (!scrapeRes.ok || scraped.error) {
      // Fall back to manual data without scraping
      return NextResponse.json({ error: scraped.error ?? 'Scrape failed', query }, { status: 500 })
    }

    // Seed the restaurant with scraped data
    const seedRes = await fetch(`${BASE_URL}/api/admin/seed-restaurant`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret,
        name: scraped.name ?? query.split(' ').slice(0, 3).join(' '),
        city: scraped.city ?? city,
        phone: scraped.phone,
        address: scraped.address,
        description: scraped.description,
        cuisine_tags: scraped.cuisine_tags ?? [],
        avg_price_mad: scraped.avg_price_mad,
        rating: scraped.rating,
        image_url: scraped.images?.[0]?.url ?? null,
      }),
    })

    const seeded = await seedRes.json()
    return NextResponse.json({ ...seeded, scraped })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
