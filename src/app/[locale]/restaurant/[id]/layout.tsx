import { createClient } from '@supabase/supabase-js'
import type { Metadata } from 'next'

export async function generateMetadata({ params }: { params: Promise<{ id: string; locale: string }> }): Promise<Metadata> {
  const { id } = await params
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { data } = await supabase
      .from('restaurants')
      .select('name, description, city, address, image_url, cuisine_tags, avg_price_mad, rating, reviews_count')
      .eq('id', id)
      .single()

    if (!data) return { title: 'Restaurant — Tablein' }

    const cuisine = (data.cuisine_tags || [])[0] || ''
    const title = `${data.name} — ${data.city || 'Casablanca'} | Tablein`
    const description = data.description
      || `${data.name}, restaurant ${cuisine} à ${data.city || 'Casablanca'}. ${data.rating > 0 ? `Note: ${data.rating}/5.` : ''} ${data.avg_price_mad ? `À partir de ${data.avg_price_mad} MAD.` : ''} Réservez ou commandez sur WhatsApp via Tablein.`

    const base = 'https://tablein-restosaas.vercel.app'
    return {
      title,
      description,
      alternates: { canonical: `${base}/fr/restaurant/${id}` },
      openGraph: {
        title,
        description,
        url: `${base}/fr/restaurant/${id}`,
        images: data.image_url ? [{ url: data.image_url, width: 800, height: 500, alt: data.name }] : [],
        type: 'website',
        locale: 'fr_MA',
        siteName: 'Tablein',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: data.image_url ? [data.image_url] : [],
      },
    }
  } catch {
    return { title: 'Restaurant — Tablein' }
  }
}

async function getRestaurantForSchema(id: string) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { data } = await supabase
      .from('restaurants')
      .select('name, description, city, address, image_url, cuisine_tags, avg_price_mad, rating, reviews_count, phone, latitude, longitude, opening_hours')
      .eq('id', id)
      .single()
    return data
  } catch {
    return null
  }
}

function getPriceRange(price: number | null): string {
  if (!price) return '€€'
  if (price < 80) return '€'
  if (price < 150) return '€€'
  if (price < 300) return '€€€'
  return '€€€€'
}

export default async function RestaurantLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ id: string; locale: string }>
}) {
  const { id } = await params
  const restaurant = await getRestaurantForSchema(id)

  if (!restaurant) return <>{children}</>

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: restaurant.name,
    description: restaurant.description,
    image: restaurant.image_url,
    telephone: restaurant.phone,
    servesCuisine: restaurant.cuisine_tags || [],
    priceRange: getPriceRange(restaurant.avg_price_mad),
    address: {
      '@type': 'PostalAddress',
      streetAddress: restaurant.address,
      addressLocality: restaurant.city || 'Casablanca',
      addressCountry: 'MA',
    },
  }

  if (restaurant.latitude && restaurant.longitude) {
    schema.geo = {
      '@type': 'GeoCoordinates',
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
    }
  }

  if (restaurant.rating > 0 && restaurant.reviews_count > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: restaurant.rating,
      reviewCount: restaurant.reviews_count,
      bestRating: 5,
      worstRating: 1,
    }
  }

  const dayMap: Record<string, string> = {
    'Lundi': 'Monday', 'Mardi': 'Tuesday', 'Mercredi': 'Wednesday',
    'Jeudi': 'Thursday', 'Vendredi': 'Friday', 'Samedi': 'Saturday', 'Dimanche': 'Sunday',
  }

  if (restaurant.opening_hours?.length) {
    schema.openingHoursSpecification = restaurant.opening_hours.map((h: { day: string; open: string; close: string }) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: dayMap[h.day] || h.day,
      opens: h.open,
      closes: h.close,
    }))
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      {children}
    </>
  )
}
