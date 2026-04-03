import { NextRequest, NextResponse } from 'next/server'

// GET /api/geocode?address=123+rue+Mohamed+V+Casablanca
export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get('address')
  if (!address) return NextResponse.json({ error: 'address requis' }, { status: 400 })

  const query = encodeURIComponent(`${address}, Maroc`)
  const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1&countrycodes=ma`

  const res = await fetch(url, {
    headers: { 'User-Agent': 'Tablein-RestoSaaS/1.0' },
  })
  const data = await res.json()

  if (!data || data.length === 0) {
    return NextResponse.json({ error: 'Adresse introuvable' }, { status: 404 })
  }

  return NextResponse.json({
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon),
    display_name: data[0].display_name,
  })
}
