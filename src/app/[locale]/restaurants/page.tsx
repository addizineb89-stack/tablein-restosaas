'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { Search, MapPin, Star, ChevronRight, Loader2, UtensilsCrossed, SlidersHorizontal, X, Phone, Navigation } from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import FavoriteButton from '@/components/FavoriteButton'

type Restaurant = {
  id: string
  name: string
  description: string | null
  city: string | null
  address: string | null
  cuisine_tags: string[] | null
  avg_price_mad: number | null
  rating: number | null
  reviews_count: number | null
  image_url: string | null
  phone: string | null
  whatsapp: string | null
  opening_hours: {day: string; open: string; close: string}[] | null
  latitude: number | null
  longitude: number | null
  has_active_promo?: boolean
}

type Dish = {
  id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  category: string
  restaurants: Restaurant
}

const CITIES = [
  { slug: 'maroc', label: '🇲🇦 Tout le Maroc' },
  { slug: 'casablanca', label: '🏙️ Casablanca' },
  { slug: 'rabat', label: '🏛️ Rabat' },
  { slug: 'marrakech', label: '🌴 Marrakech' },
  { slug: 'tanger', label: '⚓ Tanger' },
  { slug: 'fes', label: '🕌 Fès' },
  { slug: 'agadir', label: '🌊 Agadir' },
  { slug: 'meknes', label: '🏰 Meknès' },
  { slug: 'oujda', label: '🌇 Oujda' },
  { slug: 'kenitra', label: '🌿 Kénitra' },
  { slug: 'tetouan', label: '🏔️ Tétouan' },
  { slug: 'essaouira', label: '🌬️ Essaouira' },
  { slug: 'eljadida', label: '🌊 El Jadida' },
  { slug: 'benimellal', label: '⛰️ Beni Mellal' },
  { slug: 'safi', label: '🎣 Safi' },
  { slug: 'nador', label: '🌅 Nador' },
]

const CUISINE_FILTERS = ['Tous', 'Marocain', 'Fast Food', 'Burger', 'Pizza', 'Asiatique', 'Français', 'Libanais', 'Fruits de mer', 'Végétarien']

const BUDGET_OPTIONS = [
  { label: 'Tous les budgets', min: null, max: null },
  { label: '< 50 MAD', min: null, max: 50 },
  { label: '50 – 100 MAD', min: 50, max: 100 },
  { label: '100 – 200 MAD', min: 100, max: 200 },
  { label: '200+ MAD', min: 200, max: null },
]

const ZONES = ['Tous les quartiers', 'Maarif', 'Anfa', 'Centre-Ville', 'Ain Diab', 'Bourgogne', 'Gauthier', 'Racine', 'Oulfa', 'Sidi Maarouf']
const SORT_OPTIONS = [
  { value: 'rating', label: '⭐ Mieux notés' },
  { value: 'price_asc', label: '💰 Prix croissant' },
  { value: 'price_desc', label: '💎 Prix décroissant' },
  { value: 'newest', label: '🆕 Nouveaux' },
]

// Multiple photos per cuisine so each card looks different
// Local SVG placeholders (always available, no network needed)
const PLACEHOLDER_SVG: Record<string, string> = {
  'Marocain':      '/images/placeholders/marocain.svg',
  'Burger':        '/images/placeholders/burger.svg',
  'Pizza':         '/images/placeholders/pizza.svg',
  'Sushi':         '/images/placeholders/sushi.svg',
  'Asiatique':     '/images/placeholders/asiatique.svg',
  'Fast Food':     '/images/placeholders/fast-food.svg',
  'Libanais':      '/images/placeholders/libanais.svg',
  'Français':      '/images/placeholders/francais.svg',
  'Fruits de mer': '/images/placeholders/fruits-de-mer.svg',
  'Végétarien':    '/images/placeholders/vegetarien.svg',
  'Café':          '/images/placeholders/cafe.svg',
  'default':       '/images/placeholders/default.svg',
}

// Unsplash fallbacks for variety (used when no real image)
const CUISINE_PHOTOS: Record<string, string[]> = {
  'Marocain':     [
    'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?w=600&q=80',
    'https://images.unsplash.com/photo-1590846406792-0adc7f938f1d?w=600&q=80',
    'https://images.unsplash.com/photo-1484723091739-30990ff50814?w=600&q=80',
    'https://images.unsplash.com/photo-1585325701165-f84c2f13308a?w=600&q=80',
  ],
  'Burger':       [
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
    'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&q=80',
    'https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=600&q=80',
    'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&q=80',
  ],
  'Pizza':        [
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80',
    'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80',
    'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=600&q=80',
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
  ],
  'Sushi':        [
    'https://images.unsplash.com/photo-1553621042-f6e147245754?w=600&q=80',
    'https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=600&q=80',
    'https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=600&q=80',
  ],
  'Asiatique':    [
    'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=80',
    'https://images.unsplash.com/photo-1569050467447-ce54b3bbc37d?w=600&q=80',
  ],
  'Fast Food':    [
    'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600&q=80',
    'https://images.unsplash.com/photo-1562059390-a761a084768e?w=600&q=80',
    'https://images.unsplash.com/photo-1606755962773-d324e9a13086?w=600&q=80',
  ],
  'Libanais':     [
    'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&q=80',
    'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=600&q=80',
  ],
  'Français':     [
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=80',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=80',
  ],
  'Fruits de mer':[
    'https://images.unsplash.com/photo-1615141982883-c7ad0e69fd62?w=600&q=80',
    'https://images.unsplash.com/photo-1559742811-822873691df8?w=600&q=80',
  ],
  'Végétarien':   [
    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80',
    'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&q=80',
  ],
  'Café':         [
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600&q=80',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80',
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80',
  ],
  'default':      [
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&q=80',
    'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=600&q=80',
    'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=600&q=80',
    'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=600&q=80',
  ],
}

// Simple hash function to get a consistent index from restaurant ID
function hashId(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) & 0xffff
  return h
}

function isOpenNow(hours: {day: string; open: string; close: string}[] | null): boolean | null {
  if (!hours?.length) return null
  const now = new Date()
  const casaTime = new Date(now.getTime() + 60 * 60 * 1000) // UTC+1
  const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
  const todayName = dayNames[casaTime.getUTCDay()]
  const currentTime = `${String(casaTime.getUTCHours()).padStart(2,'0')}:${String(casaTime.getUTCMinutes()).padStart(2,'0')}`
  const todayHours = hours.find(h => h.day && (h.day === todayName || todayName.startsWith(h.day.slice(0,3)) || h.day.startsWith(todayName.slice(0,3))))
  if (!todayHours?.open || !todayHours?.close) return null
  return currentTime >= todayHours.open && currentTime <= todayHours.close
}

function getRestaurantPhoto(r: Restaurant): string {
  if (r.image_url) return r.image_url
  const tags = r.cuisine_tags ?? []
  for (const tag of tags) {
    const pool = CUISINE_PHOTOS[tag]
    if (pool?.length) return pool[hashId(r.id) % pool.length]
  }
  const def = CUISINE_PHOTOS['default']
  return def[hashId(r.id) % def.length]
}

function getLocalPlaceholder(r: Restaurant): string {
  const tags = r.cuisine_tags ?? []
  for (const tag of tags) {
    if (PLACEHOLDER_SVG[tag]) return PLACEHOLDER_SVG[tag]
  }
  return PLACEHOLDER_SVG['default']
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export default function RestaurantsPage() {
  const [query, setQuery] = useState('')
  const [activeCuisine, setActiveCuisine] = useState('Tous')
  const [activeBudget, setActiveBudget] = useState(0)
  const [showFilters, setShowFilters] = useState(false)

  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [dishes, setDishes] = useState<Dish[]>([])
  const [detectedCuisine, setDetectedCuisine] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [initialLoaded, setInitialLoaded] = useState(false)

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [activeZone, setActiveZone] = useState('Tous les quartiers')
  const [activeCity, setActiveCity] = useState('maroc')
  const [openNow, setOpenNow] = useState(false)
  const [minRating, setMinRating] = useState<number | null>(null)
  const [sortBy, setSortBy] = useState('rating')
  const [userCoords, setUserCoords] = useState<{lat: number; lng: number} | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)

  const search = useCallback(async (q: string, cuisine: string, budgetIdx: number, zone: string, minRat: number | null, sort: string, city: string) => {
    setLoading(true)
    const budget = BUDGET_OPTIONS[budgetIdx]
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (cuisine !== 'Tous') params.set('cuisine', cuisine)
    if (budget.min !== null) params.set('budget_min', String(budget.min))
    if (budget.max !== null) params.set('budget_max', String(budget.max))
    if (zone && zone !== 'Tous les quartiers') params.set('zone', zone)
    if (city && city !== 'maroc') params.set('city', city)
    if (minRat) params.set('min_rating', String(minRat))
    if (sort && sort !== 'rating') params.set('sort', sort)

    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 10000)
      const res = await fetch(`/api/search/global?${params.toString()}`, { signal: controller.signal })
      clearTimeout(timeout)
      const data = await res.json()
      setRestaurants(data.restaurants ?? [])
      setDishes(data.dishes ?? [])
      setDetectedCuisine(data.detected_cuisine ?? null)
    } catch {
      setRestaurants([])
      setDishes([])
    }
    setLoading(false)
    setInitialLoaded(true)
  }, [])

  // Sync filters to URL
  useEffect(() => {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (activeCuisine !== 'Tous') params.set('cuisine', activeCuisine)
    if (activeBudget !== 0) params.set('budget', String(activeBudget))
    if (activeZone !== 'Tous les quartiers') params.set('zone', activeZone)
    if (activeCity !== 'maroc') params.set('city', activeCity)
    if (openNow) params.set('open', '1')
    if (minRating) params.set('rating', String(minRating))
    if (sortBy !== 'rating') params.set('sort', sortBy)
    const newUrl = params.toString() ? `${pathname}?${params.toString()}` : pathname
    router.replace(newUrl, { scroll: false })
  }, [query, activeCuisine, activeBudget, activeZone, activeCity, openNow, minRating, sortBy, pathname, router])

  // Read URL params on mount + detect city from saved cookie
  useEffect(() => {
    const q = searchParams.get('q') || ''
    const cuisine = searchParams.get('cuisine') || 'Tous'
    const budget = Number(searchParams.get('budget') || '0')
    const zone = searchParams.get('zone') || 'Tous les quartiers'
    const cityParam = searchParams.get('city') || ''
    const open = searchParams.get('open') === '1'
    const rating = searchParams.get('rating') ? Number(searchParams.get('rating')) : null
    const sort = searchParams.get('sort') || 'rating'
    setQuery(q)
    setActiveCuisine(cuisine)
    setActiveBudget(budget)
    setActiveZone(zone)
    setOpenNow(open)
    setMinRating(rating)
    setSortBy(sort)
    // City: URL param > saved cookie > default
    if (cityParam) {
      setActiveCity(cityParam)
    } else {
      try {
        const saved = document.cookie.split(';').find(c => c.trim().startsWith('tablein_city='))?.split('=')?.[1]
        if (saved) setActiveCity(decodeURIComponent(saved))
      } catch { /* ignore */ }
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Save city preference in cookie when it changes
  useEffect(() => {
    if (activeCity && activeCity !== 'maroc') {
      document.cookie = `tablein_city=${encodeURIComponent(activeCity)};max-age=${60*60*24*30};path=/;SameSite=Lax`
    }
  }, [activeCity])

  useEffect(() => {
    const timer = setTimeout(() => {
      search(query, activeCuisine, activeBudget, activeZone, minRating, sortBy, activeCity)
    }, query ? 400 : 0)
    return () => clearTimeout(timer)
  }, [query, activeCuisine, activeBudget, activeZone, minRating, sortBy, activeCity, search])

  const hasActiveFilters = activeCuisine !== 'Tous' || activeBudget !== 0 || activeZone !== 'Tous les quartiers' || activeCity !== 'maroc' || openNow || minRating !== null || sortBy !== 'rating'

  const clearFilters = () => {
    setActiveCuisine('Tous')
    setActiveBudget(0)
    setQuery('')
    setActiveZone('Tous les quartiers')
    setActiveCity('maroc')
    setOpenNow(false)
    setMinRating(null)
    setSortBy('rating')
  }

  const displayedRestaurants = (() => {
    let list = openNow ? restaurants.filter(r => isOpenNow(r.opening_hours) !== false) : restaurants
    if (userCoords) {
      list = [...list].sort((a, b) => {
        const da = a.latitude && a.longitude ? haversineKm(userCoords.lat, userCoords.lng, a.latitude, a.longitude) : 9999
        const db = b.latitude && b.longitude ? haversineKm(userCoords.lat, userCoords.lng, b.latitude, b.longitude) : 9999
        return da - db
      })
    }
    return list
  })()

  const showDishes = query.length > 0 && dishes.length > 0

  return (
    <div className="min-h-screen bg-zinc-950 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-b from-zinc-900 to-zinc-950 border-b border-zinc-800 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <Link href="/fr" className="font-bold text-primary-400 text-lg">Tablein</Link>
            <Link href="/fr/auth/login" className="text-xs text-zinc-400 hover:text-white transition">
              Espace restaurateur →
            </Link>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Restaurant, plat, cuisine..."
                className="w-full bg-zinc-800 border border-zinc-700 rounded-2xl pl-11 pr-10 py-3 text-sm text-white focus:outline-none focus:border-primary-500 transition"
              />
              {query && (
                <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
                  <X size={14} />
                </button>
              )}
            </div>
            <button
              onClick={async () => {
                if (userCoords) { setUserCoords(null); return }
                setGeoLoading(true)
                navigator.geolocation.getCurrentPosition(
                  pos => {
                    const { latitude: lat, longitude: lng } = pos.coords
                    setUserCoords({ lat, lng })
                    setGeoLoading(false)
                    // Auto-detect nearest city
                    const CITY_COORDS: { slug: string; lat: number; lng: number }[] = [
                      { slug: 'casablanca', lat: 33.5731, lng: -7.5898 },
                      { slug: 'rabat', lat: 33.9716, lng: -6.8498 },
                      { slug: 'marrakech', lat: 31.6295, lng: -7.9811 },
                      { slug: 'tanger', lat: 35.7595, lng: -5.834 },
                      { slug: 'fes', lat: 34.0181, lng: -5.0078 },
                      { slug: 'agadir', lat: 30.4278, lng: -9.5981 },
                      { slug: 'meknes', lat: 33.8935, lng: -5.5473 },
                      { slug: 'oujda', lat: 34.6814, lng: -1.9086 },
                      { slug: 'kenitra', lat: 34.2610, lng: -6.5802 },
                      { slug: 'tetouan', lat: 35.5785, lng: -5.3684 },
                      { slug: 'essaouira', lat: 31.5085, lng: -9.7595 },
                      { slug: 'eljadida', lat: 33.2316, lng: -8.5007 },
                      { slug: 'safi', lat: 32.2994, lng: -9.2372 },
                      { slug: 'nador', lat: 35.1681, lng: -2.9335 },
                      { slug: 'benimellal', lat: 32.3373, lng: -6.3498 },
                    ]
                    const haversine = (lat1: number, lng1: number, lat2: number, lng2: number) => {
                      const R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLng = (lng2-lng1)*Math.PI/180
                      const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2
                      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
                    }
                    let nearest = CITY_COORDS[0], minDist = Infinity
                    for (const c of CITY_COORDS) {
                      const d = haversine(lat, lng, c.lat, c.lng)
                      if (d < minDist) { minDist = d; nearest = c }
                    }
                    if (minDist < 80) setActiveCity(nearest.slug) // within 80km
                  },
                  () => setGeoLoading(false),
                  { timeout: 8000 }
                )
              }}
              className={`flex items-center gap-1.5 px-3 py-3 rounded-2xl border text-sm font-medium transition whitespace-nowrap ${
                userCoords
                  ? 'bg-blue-500/10 border-blue-500 text-blue-400'
                  : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-white'
              }`}
              title="Trier par distance"
            >
              {geoLoading ? <Loader2 size={15} className="animate-spin" /> : <Navigation size={15} />}
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-3 rounded-2xl border text-sm font-medium transition ${
                hasActiveFilters
                  ? 'bg-primary-500/10 border-primary-500 text-primary-400'
                  : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-white'
              }`}
            >
              <SlidersHorizontal size={15} />
              {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-primary-500" />}
            </button>
          </div>

          {/* Filtre ville (toujours visible) */}
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
            {CITIES.map(c => (
              <button
                key={c.slug}
                onClick={() => setActiveCity(c.slug)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition flex-shrink-0 ${
                  activeCity === c.slug
                    ? 'bg-blue-500 text-white'
                    : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Cuisine rapide (toujours visible) */}
          <div className="flex gap-2 mt-2 overflow-x-auto pb-1 scrollbar-hide">
            {CUISINE_FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setActiveCuisine(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition flex-shrink-0 ${
                  activeCuisine === f
                    ? 'bg-primary-500 text-white'
                    : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Panel budget (optionnel) */}
          {showFilters && (
            <div className="mt-3 space-y-2 pb-2">
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">Budget par personne</p>
              <div className="flex gap-2 flex-wrap">
                {BUDGET_OPTIONS.map((b, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveBudget(i)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                      activeBudget === i
                        ? 'bg-primary-500 text-white'
                        : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              {/* Zone filter */}
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide mt-3">Quartier</p>
              <div className="flex gap-2 flex-wrap mt-1">
                {ZONES.map(z => (
                  <button key={z} onClick={() => setActiveZone(z)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                      activeZone === z ? 'bg-primary-500 text-white' : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white'
                    }`}>
                    {z === 'Tous les quartiers' ? 'Tous' : z}
                  </button>
                ))}
              </div>

              {/* Rating filter */}
              <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide mt-3">Note minimum</p>
              <div className="flex gap-2 mt-1">
                {[null, 3, 4, 4.5].map(r => (
                  <button key={String(r)} onClick={() => setMinRating(r)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                      minRating === r ? 'bg-primary-500 text-white' : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white'
                    }`}>
                    {r === null ? 'Toutes' : `${r}+ ⭐`}
                  </button>
                ))}
              </div>

              {/* Open Now + Sort row */}
              <div className="flex items-center gap-3 mt-3">
                <button
                  onClick={() => setOpenNow(!openNow)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition border ${
                    openNow ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-white'
                  }`}>
                  <span className={`w-2 h-2 rounded-full ${openNow ? 'bg-green-400' : 'bg-zinc-600'}`} />
                  Ouvert maintenant
                </button>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="flex-1 bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:border-primary-500">
                  {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              {hasActiveFilters && (
                <button onClick={clearFilters} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 mt-1">
                  <X size={12} /> Effacer les filtres
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
          </div>
        ) : (
          <>
            {/* Badge cuisine détectée */}
            {detectedCuisine && query && activeCuisine === 'Tous' && (
              <div className="flex items-center gap-2 text-sm text-zinc-400">
                <span>Résultats pour</span>
                <span className="bg-primary-500/20 text-primary-400 text-xs px-2 py-1 rounded-full font-medium">
                  {detectedCuisine}
                </span>
                <span>· "{query}"</span>
              </div>
            )}

            {/* Plats trouvés */}
            {showDishes && (
              <section>
                <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-3 flex items-center gap-2">
                  Plats trouvés
                  <span className="bg-primary-500/20 text-primary-400 text-xs px-2 py-0.5 rounded-full">{dishes.length}</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dishes.map(dish => (
                    <Link
                      key={dish.id}
                      href={`/fr/restaurant/${dish.restaurants.id}`}
                      className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-zinc-700 transition flex gap-3 p-3 group"
                    >
                      <div className="w-16 h-16 rounded-xl bg-zinc-800 flex-shrink-0 overflow-hidden">
                        {dish.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={dish.image_url} alt={dish.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <UtensilsCrossed size={20} className="text-zinc-600" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-white text-sm truncate">{dish.name}</p>
                        {dish.description && (
                          <p className="text-zinc-500 text-xs truncate mt-0.5">{dish.description}</p>
                        )}
                        <div className="flex items-center justify-between mt-1.5">
                          <span className="text-primary-400 font-bold text-sm">{dish.price} MAD</span>
                          <span className="text-zinc-500 text-xs truncate ml-2">{dish.restaurants.name}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Restaurants */}
            <section>
              <div className="flex items-center justify-between mb-3">
                {showDishes ? (
                  <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide flex items-center gap-2">
                    Restaurants
                    <span className="bg-zinc-700 text-zinc-300 text-xs px-2 py-0.5 rounded-full">{displayedRestaurants.length}</span>
                  </h2>
                ) : (
                  <p className="text-sm text-zinc-400">
                    <span className="font-semibold text-white">{displayedRestaurants.length}</span> restaurant{displayedRestaurants.length !== 1 ? 's' : ''} trouvé{displayedRestaurants.length !== 1 ? 's' : ''}
                    {activeCity !== 'maroc' && (
                      <span className="text-blue-400 ml-1">· {CITIES.find(c => c.slug === activeCity)?.label?.replace(/^.{2,3}\s/, '')}</span>
                    )}
                  </p>
                )}
                {hasActiveFilters && (
                  <button onClick={clearFilters} className="text-xs text-zinc-500 hover:text-red-400 transition flex items-center gap-1">
                    <X size={12} /> Effacer
                  </button>
                )}
              </div>

              {displayedRestaurants.length === 0 && initialLoaded ? (
                <div className="text-center py-16 text-zinc-500">
                  <UtensilsCrossed className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">Aucun restaurant trouvé</p>
                  <p className="text-xs mt-1">Essayez "marocain", "pizza", "burger"...</p>
                  {hasActiveFilters && (
                    <button onClick={clearFilters} className="mt-3 text-xs text-primary-400 hover:underline">
                      Effacer les filtres
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {displayedRestaurants.map(r => (
                    <RestaurantCard
                      key={r.id}
                      r={r}
                      distance={userCoords && r.latitude && r.longitude
                        ? haversineKm(userCoords.lat, userCoords.lng, r.latitude, r.longitude)
                        : null
                      }
                    />
                  ))}
                </div>
              )}
            </section>

            {/* CTA restaurateur */}
            {initialLoaded && (
              <div className="bg-gradient-to-r from-primary-500/10 to-purple-500/10 border border-primary-500/20 rounded-2xl p-6 text-center">
                <h3 className="font-bold text-white mb-2">Vous êtes restaurateur ?</h3>
                <p className="text-zinc-400 text-sm mb-4">Rejoignez Tablein et recevez des commandes en ligne dès aujourd'hui.</p>
                <Link
                  href="/fr/auth/register"
                  className="inline-block bg-primary-500 hover:bg-primary-400 text-white px-6 py-2.5 rounded-xl font-medium text-sm transition"
                >
                  Créer mon compte gratuitement
                </Link>
              </div>
            )}
          </>
        )}
      </div>
      <BottomNav />
    </div>
  )
}

function RestaurantCard({ r, distance }: { r: Restaurant; distance: number | null }) {
  const photo = getRestaurantPhoto(r)
  const placeholder = getLocalPlaceholder(r)
  const openStatus = isOpenNow(r.opening_hours)

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-zinc-700 hover:shadow-lg hover:shadow-black/20 transition group">
      <Link href={`/fr/restaurant/${r.id}`}>
        <div className="aspect-[16/9] bg-zinc-800 relative overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo}
            alt={r.name}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).src = placeholder
            }}
          />
          <div className="absolute top-2 right-2 flex flex-col items-end gap-1.5">
            <FavoriteButton restaurantId={r.id} />
            {r.rating ? (
              <div className="bg-black/60 backdrop-blur-sm text-yellow-400 text-xs font-bold px-2 py-1 rounded-lg flex items-center gap-1">
                <Star size={10} fill="currentColor" />
                {Number(r.rating).toFixed(1)}
                {r.reviews_count ? <span className="text-zinc-400 font-normal">({r.reviews_count})</span> : null}
              </div>
            ) : null}
          </div>
          {openStatus !== null && (
            <div className={`absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
              openStatus ? 'bg-green-500/80 text-white' : 'bg-red-500/70 text-white'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${openStatus ? 'bg-white' : 'bg-white'}`} />
              {openStatus ? 'Ouvert' : 'Fermé'}
            </div>
          )}
          {r.has_active_promo && (
            <div className="absolute top-8 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500/80 text-white">
              🔥 Promo
            </div>
          )}
          {/* Badge cuisine + distance */}
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
            {(r.cuisine_tags ?? []).length > 0 && (
              <span className="bg-black/60 backdrop-blur-sm text-white text-[10px] px-2 py-0.5 rounded-full">
                {(r.cuisine_tags ?? [])[0]}
              </span>
            )}
            {distance !== null && (
              <span className="bg-blue-500/80 backdrop-blur-sm text-white text-[10px] px-2 py-0.5 rounded-full flex items-center gap-0.5">
                <Navigation size={8} />
                {distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="p-4">
        <Link href={`/fr/restaurant/${r.id}`}>
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-bold text-white text-sm leading-tight">{r.name}</h3>
            <ChevronRight size={14} className="text-zinc-600 shrink-0 mt-0.5 group-hover:text-primary-400 transition" />
          </div>
        </Link>

        {(r.city || r.address) && (
          <div className="flex items-center gap-1 text-zinc-500 text-xs">
            <MapPin size={10} />
            <span className="truncate">{r.address ? `${r.address}, ${r.city}` : r.city}</span>
          </div>
        )}

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-zinc-800 gap-2">
          {r.avg_price_mad ? (
            <span className="text-xs text-zinc-500">~{r.avg_price_mad} MAD</span>
          ) : (
            <span className="text-xs text-zinc-600 italic">Prix libre</span>
          )}
          <div className="flex items-center gap-2">
            {r.phone && (
              <a
                href={`tel:${r.phone}`}
                onClick={e => e.stopPropagation()}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-400 hover:text-white transition"
                title="Appeler"
              >
                <Phone size={14} />
              </a>
            )}
            {(r.whatsapp ?? r.phone ?? process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT) && (
              <a
                href={`https://wa.me/${(r.whatsapp ?? r.phone ?? process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT ?? '').replace(/[^0-9]/g, '')}?text=${encodeURIComponent(r.whatsapp ?? r.phone ? `Bonjour ${r.name}, je vous contacte via Tablein.` : `Bonjour, je souhaite contacter le restaurant ${r.name} via Tablein.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                className="p-2 rounded-xl bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/20 text-[#25D366] transition"
                title="WhatsApp"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              </a>
            )}
            <Link href={`/fr/restaurant/${r.id}`} className="text-[10px] text-primary-400 font-medium hover:underline">
              Voir →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
