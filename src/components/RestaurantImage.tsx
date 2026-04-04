'use client'

// Stable Unsplash fallback photos per cuisine (photo IDs that have been stable for years)
const FALLBACK_PHOTOS: Record<string, string[]> = {
  'Marocain':      [
    'https://images.unsplash.com/photo-1585325701165-f84c2f13308a?w=600&q=80',
    'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?w=600&q=80',
    'https://images.unsplash.com/photo-1590846406792-0adc7f938f1d?w=600&q=80',
    'https://images.unsplash.com/photo-1484723091739-30990ff50814?w=600&q=80',
  ],
  'Burger':        [
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
    'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&q=80',
    'https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=600&q=80',
    'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&q=80',
  ],
  'Pizza':         [
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80',
    'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80',
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
  ],
  'Sushi':         [
    'https://images.unsplash.com/photo-1553621042-f6e147245754?w=600&q=80',
    'https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=600&q=80',
    'https://images.unsplash.com/photo-1559314809-0d155014e29e?w=600&q=80',
  ],
  'Asiatique':     [
    'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=80',
    'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=600&q=80',
  ],
  'Fast Food':     [
    'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600&q=80',
    'https://images.unsplash.com/photo-1562059390-a761a084768e?w=600&q=80',
    'https://images.unsplash.com/photo-1606755962773-d324e9a13086?w=600&q=80',
  ],
  'Libanais':      [
    'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80',
    'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&q=80',
  ],
  'Français':      [
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
    'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=600&q=80',
  ],
  'Fruits de mer': [
    'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600&q=80',
    'https://images.unsplash.com/photo-1498654896293-37aacf113fd9?w=600&q=80',
    'https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600&q=80',
  ],
  'Végétarien':    [
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80',
    'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=80',
  ],
  'Café':          [
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=600&q=80',
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600&q=80',
  ],
  'default':       [
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80',
    'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600&q=80',
    'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=600&q=80',
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&q=80',
  ],
}

function hashStr(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffff
  return h
}

export function getCuisineFallback(id: string, cuisineTags?: string[] | null): string {
  const tags = cuisineTags ?? []
  for (const tag of tags) {
    const pool = FALLBACK_PHOTOS[tag]
    if (pool?.length) return pool[hashStr(id) % pool.length]
  }
  const def = FALLBACK_PHOTOS['default']
  return def[hashStr(id) % def.length]
}

interface RestaurantImageProps {
  src: string | null | undefined
  alt: string
  id: string
  cuisineTags?: string[] | null
  className?: string
}

export default function RestaurantImage({ src, alt, id, cuisineTags, className = 'w-full h-full object-cover' }: RestaurantImageProps) {
  const fallback = getCuisineFallback(id, cuisineTags)
  const primarySrc = src || fallback

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={primarySrc}
      alt={alt}
      className={className}
      onError={(e) => {
        const img = e.target as HTMLImageElement
        if (img.src !== fallback) {
          img.src = fallback
        }
      }}
    />
  )
}
