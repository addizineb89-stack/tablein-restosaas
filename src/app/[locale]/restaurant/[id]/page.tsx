'use client'

import React, { use, useEffect, useState, useCallback, useRef } from 'react'
import { Star, MapPin, Clock, ArrowLeft, Phone, ShoppingBag, Search, Sparkles, X, MessageSquare, Loader2, ThumbsUp, Navigation, ExternalLink, ChefHat, UserCheck } from 'lucide-react'
import BottomNav from '@/components/BottomNav'
import { getCuisineFallback } from '@/components/RestaurantImage'
import FavoriteButton from '@/components/FavoriteButton'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { createClient } from '@/lib/supabase'
import { useCartStore } from '@/store/cart'
import CartFab from '@/components/cart/CartFab'
import { Plus } from 'lucide-react'

const RestaurantMap = dynamic(() => import('@/components/map/RestaurantMap'), { ssr: false })

type Review = {
  id: string
  reviewer_name: string
  rating: number
  comment: string | null
  created_at: string
}

type Restaurant = {
  id: string
  name: string
  description: string | null
  phone: string | null
  whatsapp: string | null
  address: string | null
  city: string
  image_url: string | null
  cover_url: string | null
  cuisine_tags: string[]
  avg_price_mad: number | null
  rating: number
  reviews_count: number
  latitude: number | null
  longitude: number | null
  opening_hours: { day: string; open: string; close: string }[] | null
}

type MenuItemType = {
  id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  category: string
  is_available: boolean
}

function isOpenNow(hours: { day: string; open: string; close: string }[] | null): boolean | null {
  if (!hours?.length) return null
  const now = new Date()
  const casaTime = new Date(now.getTime() + 60 * 60 * 1000)
  const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
  const todayName = dayNames[casaTime.getUTCDay()]
  const currentTime = `${String(casaTime.getUTCHours()).padStart(2,'0')}:${String(casaTime.getUTCMinutes()).padStart(2,'0')}`
  const todayHours = hours.find(h => h.day && (h.day === todayName || todayName.startsWith(h.day.slice(0,3)) || h.day.startsWith(todayName.slice(0,3))))
  if (!todayHours?.open || !todayHours?.close) return null
  return currentTime >= todayHours.open && currentTime <= todayHours.close
}

function CopyLinkButton({ id }: { id: string }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(`https://tablein-restosaas.vercel.app/fr/restaurant/${id}`)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
      className="flex items-center gap-1.5 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 rounded-xl text-xs font-medium transition"
    >
      {copied ? <span className="text-green-400">✓ Copié</span> : <>🔗 Copier</>}
    </button>
  )
}

export default function RestaurantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [menu, setMenu] = useState<MenuItemType[]>([])
  const [activeCategory, setActiveCategory] = useState('Tous')
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<MenuItemType[] | null>(null)
  const [searching, setSearching] = useState(false)
  const { addItem, setRestaurantId } = useCartStore()

  // Map
  const [mapCoords, setMapCoords] = useState<{ lat: number; lng: number } | null>(null)

  // Photo gallery
  const galleryRef = useRef<HTMLDivElement>(null)
  const [activePhoto, setActivePhoto] = useState(0)

  // Reviews
  const [reviews, setReviews] = useState<Review[]>([])
  const [reviewerName, setReviewerName] = useState('')
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewComment, setReviewComment] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewSubmitted, setReviewSubmitted] = useState(false)
  const [hoverRating, setHoverRating] = useState(0)

  // WhatsApp reservation modal
  const [showReserveModal, setShowReserveModal] = useState(false)
  const [reservePersons, setReservePersons] = useState('2')
  const [reserveDate, setReserveDate] = useState('')
  const [reserveTime, setReserveTime] = useState('20:00')
  const [reserveName, setReserveName] = useState('')

  function trackEvent(event_type: 'call_click' | 'whatsapp_click' | 'view_click') {
    try {
      const visitorId = localStorage.getItem('tablein_visitor') || undefined
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restaurant_id: id, event_type, visitor_id: visitorId }),
      }).catch(() => {})
    } catch { /* ignore */ }
  }

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const [{ data: resto }, { data: items }] = await Promise.all([
        supabase.from('restaurants').select('*').eq('id', id).single(),
        supabase.from('menu_items').select('*').eq('restaurant_id', id).eq('is_available', true).order('sort_order').order('category'),
      ])
      if (resto) { setRestaurant(resto as Restaurant); setRestaurantId(id) }
      if (items) setMenu(items as MenuItemType[])
      setLoading(false)
    }
    load()
    // Load reviews
    fetch(`/api/reviews?restaurant_id=${id}`)
      .then(r => r.json())
      .then(d => setReviews(d.reviews ?? []))
      .catch(() => {})
  }, [id, setRestaurantId])

  // Track page view (anonymous, deduplicated per day)
  useEffect(() => {
    if (!restaurant) return
    try {
      let visitorId = localStorage.getItem('tablein_visitor')
      if (!visitorId) {
        visitorId = Math.random().toString(36).slice(2) + Date.now().toString(36)
        localStorage.setItem('tablein_visitor', visitorId)
      }
      // Track page view in both tables
      const trackBody = { restaurant_id: id, visitor_id: visitorId }
      fetch('/api/track-view', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(trackBody) }).catch(() => {})
      fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...trackBody, event_type: 'page_view' }) }).catch(() => {})
    } catch { /* localStorage might be blocked */ }
  }, [restaurant, id])

  // Géocodage auto si pas de coordonnées en base
  useEffect(() => {
    if (!restaurant) return
    if (restaurant.latitude && restaurant.longitude) {
      setMapCoords({ lat: restaurant.latitude, lng: restaurant.longitude })
      return
    }
    if (restaurant.address || restaurant.city) {
      const q = [restaurant.address, restaurant.city].filter(Boolean).join(', ')
      fetch(`/api/geocode?address=${encodeURIComponent(q)}`)
        .then(r => r.json())
        .then(d => { if (d.lat) setMapCoords({ lat: d.lat, lng: d.lng }) })
        .catch(() => {})
    }
  }, [restaurant])

  async function submitReview(e: React.FormEvent) {
    e.preventDefault()
    if (!reviewRating || !reviewerName.trim()) return
    setSubmittingReview(true)
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ restaurant_id: id, reviewer_name: reviewerName, rating: reviewRating, comment: reviewComment }),
    })
    const data = await res.json()
    if (data.review) {
      setReviews(prev => [data.review, ...prev])
      setReviewSubmitted(true)
      setReviewerName('')
      setReviewRating(0)
      setReviewComment('')
    }
    setSubmittingReview(false)
  }

  const categories = ['Tous', ...Array.from(new Set(menu.map(i => i.category)))]
  const filtered = searchResults ?? (activeCategory === 'Tous' ? menu : menu.filter(i => i.category === activeCategory))

  const handleSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setSearchResults(null); return }
    setSearching(true)
    try {
      const res = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, restaurant_id: id }),
      })
      const data = await res.json()
      setSearchResults(data.items ?? [])
    } catch { setSearchResults(null) }
    setSearching(false)
  }, [id])

  useEffect(() => {
    const t = setTimeout(() => handleSearch(searchQuery), 500)
    return () => clearTimeout(t)
  }, [searchQuery, handleSearch])

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-zinc-400">
        Restaurant introuvable.
      </div>
    )
  }

  // Local SVG placeholders (toujours disponibles, aucun réseau requis)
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
  }
  const CUISINE_EXTRAS: Record<string, string[]> = {
    'Marocain':  ['https://images.unsplash.com/photo-1590846406792-0adc7f938f1d?w=1200&q=80','https://images.unsplash.com/photo-1484723091739-30990ff50814?w=1200&q=80'],
    'Burger':    ['https://images.unsplash.com/photo-1550547660-d9450f859349?w=1200&q=80','https://images.unsplash.com/photo-1561758033-d89a9ad46330?w=1200&q=80'],
    'Pizza':     ['https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=1200&q=80','https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=1200&q=80'],
    'Sushi':     ['https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=1200&q=80','https://images.unsplash.com/photo-1617196034183-421b4040ed20?w=1200&q=80'],
    'Café':      ['https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&q=80','https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1200&q=80'],
    'Fast Food': ['https://images.unsplash.com/photo-1562059390-a761a084768e?w=1200&q=80','https://images.unsplash.com/photo-1606755962773-d324e9a13086?w=1200&q=80'],
  }

  // Build photo gallery: real photos first, then Unsplash fallbacks
  const photoGallery: string[] = []
  if (restaurant.image_url) photoGallery.push(restaurant.image_url)
  if (restaurant.cover_url && restaurant.cover_url !== restaurant.image_url) photoGallery.push(restaurant.cover_url)

  if (photoGallery.length < 3) {
    const tag = (restaurant.cuisine_tags ?? []).find(t => PLACEHOLDER_SVG[t]) || ''
    const extras = CUISINE_EXTRAS[tag] || []
    for (const e of extras) {
      if (photoGallery.length >= 3) break
      photoGallery.push(e)
    }
    // Final fallback: cuisine-based Unsplash
    if (photoGallery.length === 0) {
      photoGallery.push(getCuisineFallback(restaurant.id, restaurant.cuisine_tags))
    }
  }

  // Liens Google
  const googleSearch = encodeURIComponent(`${restaurant.name} ${restaurant.city || 'Casablanca'}`)
  const googleMapsUrl = `https://www.google.com/maps/search/${googleSearch}`
  const googleReviewsUrl = `https://www.google.com/search?q=${googleSearch}+avis+clients`
  const googleMenuUrl = `https://www.google.com/search?q=${googleSearch}+menu`
  const openStatus = isOpenNow(restaurant.opening_hours)

  function handleGalleryScroll() {
    const el = galleryRef.current
    if (!el) return
    const idx = Math.round(el.scrollLeft / el.clientWidth)
    setActivePhoto(idx)
  }

  return (
    <div className="min-h-screen pb-32 bg-zinc-950">

      {/* Photo Gallery Hero */}
      <div className="relative h-[40vh] w-full overflow-hidden">
        <div
          ref={galleryRef}
          onScroll={handleGalleryScroll}
          className="flex h-full w-full overflow-x-auto snap-x snap-mandatory scroll-smooth"
          style={{ scrollbarWidth: 'none' } as React.CSSProperties}
        >
          {photoGallery.map((photo, i) => (
            <div key={i} className="flex-none w-full h-full snap-center relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo}
                alt={`${restaurant.name} ${i + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const img = e.target as HTMLImageElement
                  const fb = getCuisineFallback(restaurant.id, restaurant.cuisine_tags)
                  if (img.src !== fb) img.src = fb
                }}
              />
            </div>
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent pointer-events-none" />

        {/* Back button */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
          <Link href="/fr/restaurants" className="w-10 h-10 bg-zinc-950/60 backdrop-blur-md rounded-full flex items-center justify-center hover:bg-zinc-900 transition">
            <ArrowLeft size={20} className="text-white" />
          </Link>
          <div className="flex items-center gap-2">
            <FavoriteButton restaurantId={id} className="bg-zinc-950/60 backdrop-blur-md hover:bg-zinc-900" />
            {photoGallery.length > 1 && (
              <span className="bg-zinc-950/60 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-full font-medium">
                {activePhoto + 1} / {photoGallery.length}
              </span>
            )}
          </div>
        </div>

        {/* Dot indicators */}
        {photoGallery.length > 1 && (
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5 z-10">
            {photoGallery.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  galleryRef.current?.scrollTo({ left: i * (galleryRef.current?.clientWidth ?? 0), behavior: 'smooth' })
                }}
                className={`rounded-full transition-all ${i === activePhoto ? 'bg-white w-4 h-2' : 'bg-white/40 w-2 h-2'}`}
              />
            ))}
          </div>
        )}
      </div>

      <main className="max-w-3xl mx-auto px-4 -mt-10 relative z-10">

        {/* Info Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl mb-6">
          <div className="flex justify-between items-start mb-3">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-white mb-1">{restaurant.name}</h1>
              {restaurant.description && (
                <p className="text-sm text-zinc-400 mb-2 line-clamp-2">{restaurant.description}</p>
              )}
              {openStatus !== null && (
                <div className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full mb-2 ${
                  openStatus ? 'bg-green-500/15 text-green-400 border border-green-500/20' : 'bg-red-500/15 text-red-400 border border-red-500/20'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${openStatus ? 'bg-green-400' : 'bg-red-400'}`} />
                  {openStatus ? 'Ouvert maintenant' : 'Fermé en ce moment'}
                </div>
              )}
              <div className="flex flex-wrap gap-3 text-sm text-zinc-400">
                {restaurant.address && (
                  <span className="flex items-center gap-1">
                    <MapPin size={13} className="text-primary-500" />
                    {restaurant.address}, {restaurant.city}
                  </span>
                )}
                {restaurant.avg_price_mad && (
                  <span className="flex items-center gap-1">
                    <Clock size={13} className="text-primary-500" />
                    ~{restaurant.avg_price_mad} MAD / pers.
                  </span>
                )}
              </div>
            </div>
            {restaurant.rating > 0 && (
              <div className="flex flex-col items-center bg-zinc-950 rounded-2xl p-3 border border-zinc-800 ml-3 shrink-0">
                <div className="flex items-center gap-1 text-yellow-500 font-bold">
                  <Star size={14} className="fill-yellow-500" />
                  {restaurant.rating}
                </div>
                <span className="text-[10px] text-zinc-500">({restaurant.reviews_count})</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {(restaurant.cuisine_tags ?? []).map(tag => (
              <span key={tag} className="bg-zinc-800 text-zinc-300 text-xs px-3 py-1 rounded-full">{tag}</span>
            ))}
          </div>

          <div className="flex gap-3">
            {restaurant.phone && (
              <a
                href={`tel:${restaurant.phone}`}
                onClick={() => trackEvent('call_click')}
                className="flex-1 flex items-center justify-center gap-2 border border-zinc-700 hover:bg-zinc-800 text-zinc-300 py-2.5 rounded-xl transition text-sm font-medium"
              >
                <Phone size={16} />
                Appeler
              </a>
            )}
            <Link
              href={`/fr/restaurant/${id}/reserve`}
              className="flex-1 flex items-center justify-center gap-2 bg-primary-500/10 hover:bg-primary-500/20 border border-primary-500/30 text-primary-400 py-2.5 rounded-xl transition text-sm font-medium"
            >
              Réserver une table
            </Link>
            {(restaurant.whatsapp ?? restaurant.phone ?? process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT) && (
              <button
                onClick={() => { trackEvent('whatsapp_click'); setShowReserveModal(true) }}
                className="flex-1 flex items-center justify-center gap-2 bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/20 text-[#25D366] py-2.5 rounded-xl transition text-sm font-medium"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                WhatsApp
              </button>
            )}
          </div>

          {/* Boutons de partage */}
          <div className="mt-4 pt-4 border-t border-zinc-800">
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-3">Partager</p>
            <div className="flex gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${restaurant.name} à ${restaurant.city || 'Casablanca'} — Réservez sur Tablein : https://tablein-restosaas.vercel.app/fr/restaurant/${id}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-2 bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/20 text-[#25D366] rounded-xl text-xs font-medium transition"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://tablein-restosaas.vercel.app/fr/restaurant/${id}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 rounded-xl text-xs font-medium transition"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                Facebook
              </a>
              <CopyLinkButton id={id} />
            </div>
          </div>

          {/* Horaires d'ouverture */}
          {restaurant.opening_hours && restaurant.opening_hours.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide flex items-center gap-1 mb-2">
                <Clock size={12} className="text-primary-500" /> Horaires d'ouverture
              </p>
              <div className="space-y-1">
                {restaurant.opening_hours.map((h, i) => {
                  const now = new Date()
                  const casaTime = new Date(now.getTime() + 60 * 60 * 1000)
                  const dayNames = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
                  const todayName = dayNames[casaTime.getUTCDay()]
                  const isToday = h.day === todayName || todayName.startsWith(h.day?.slice(0,3) ?? '') || (h.day?.startsWith(todayName.slice(0,3)) ?? false)
                  return (
                    <div key={i} className={`flex justify-between text-xs px-2 py-1 rounded-lg ${isToday ? 'bg-primary-500/10 text-white' : 'text-zinc-500'}`}>
                      <span className={isToday ? 'font-semibold text-primary-400' : ''}>{h.day}</span>
                      <span>{h.open} – {h.close}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Carte */}
          {mapCoords && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide flex items-center gap-1">
                  <MapPin size={12} className="text-primary-500" /> Localisation
                </p>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${mapCoords.lat},${mapCoords.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1 transition"
                >
                  <Navigation size={11} /> Itinéraire
                </a>
              </div>
              <RestaurantMap
                lat={mapCoords.lat}
                lng={mapCoords.lng}
                name={restaurant.name}
                address={restaurant.address}
              />
            </div>
          )}
        </div>

        {/* Menu */}
        {menu.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <ShoppingBag size={20} className="text-primary-500" />
                Commander en ligne
              </h2>
            </div>

            {/* Recherche sémantique */}
            <div className="relative mb-4">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {searching
                  ? <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                  : <Sparkles size={15} className="text-primary-400" />
                }
              </div>
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Rechercher un plat... ex: quelque chose de chaud, sans gluten"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-9 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition"
              />
              {searchQuery && (
                <button
                  onClick={() => { setSearchQuery(''); setSearchResults(null) }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {searchResults && (
              <p className="text-xs text-primary-400 mb-3 flex items-center gap-1">
                <Search size={11} />
                {searchResults.length} résultat{searchResults.length !== 1 ? 's' : ''} pour &quot;{searchQuery}&quot;
              </p>
            )}

            {/* Category tabs — masqués pendant la recherche */}
            {!searchResults && (
              <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition shrink-0 ${
                      activeCategory === cat
                        ? 'bg-primary-500 text-white'
                        : 'bg-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-3">
              {filtered.map(item => (
                <div
                  key={item.id}
                  className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-2xl p-4 flex gap-4 transition group cursor-pointer"
                  onClick={() => addItem({ id: item.id, name: item.name, price: item.price })}
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white group-hover:text-primary-400 transition mb-1">{item.name}</h3>
                    {item.description && (
                      <p className="text-xs text-zinc-500 line-clamp-2 mb-2">{item.description}</p>
                    )}
                    <span className="font-bold text-primary-400">{item.price} MAD</span>
                  </div>
                  <div className="relative w-24 h-24 shrink-0">
                    {item.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image_url} alt={item.name} className="w-full h-full rounded-xl object-cover" />
                    ) : (
                      <div className="w-full h-full rounded-xl bg-zinc-800 flex items-center justify-center text-3xl">
                        🍽️
                      </div>
                    )}
                    <button
                      className="absolute -bottom-1.5 -right-1.5 w-8 h-8 bg-primary-500 hover:bg-primary-400 rounded-tl-xl rounded-br-xl flex items-center justify-center text-white shadow-lg transition"
                      onClick={e => { e.stopPropagation(); addItem({ id: item.id, name: item.name, price: item.price }) }}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {menu.length === 0 && (
          <div className="space-y-4 mb-6">
            {/* Voir le menu sur Google */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                  <ChefHat size={20} className="text-blue-400" />
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">Menu non encore ajouté</p>
                  <p className="text-xs text-zinc-500">Consultez les informations du restaurant en ligne</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={googleMenuUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 py-2.5 rounded-xl text-xs font-medium transition"
                >
                  <ExternalLink size={13} /> Menu sur Google
                </a>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 py-2.5 rounded-xl text-xs font-medium transition"
                >
                  <MapPin size={13} /> Voir sur Maps
                </a>
              </div>
            </div>

            {/* CTA pour le propriétaire */}
            <div className="bg-gradient-to-r from-primary-500/5 to-orange-500/5 border border-primary-500/20 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-primary-500/10 rounded-xl flex items-center justify-center">
                  <UserCheck size={20} className="text-primary-400" />
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">Vous êtes le propriétaire ?</p>
                  <p className="text-xs text-zinc-500">Ajoutez votre menu et recevez des commandes</p>
                </div>
              </div>
              <Link
                href="/fr/auth/register"
                className="block w-full text-center bg-primary-500 hover:bg-primary-400 text-white text-sm font-semibold py-2.5 rounded-xl transition"
              >
                Revendiquer ce restaurant →
              </Link>
            </div>
          </div>
        )}

        {/* ===== AVIS CLIENTS ===== */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <MessageSquare size={20} className="text-primary-500" />
              <h2 className="text-xl font-bold text-white">Avis clients</h2>
              {reviews.length > 0 && (
                <span className="bg-zinc-800 text-zinc-400 text-xs px-2 py-0.5 rounded-full">{reviews.length}</span>
              )}
            </div>
            <a
              href={googleReviewsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 rounded-xl transition"
            >
              <ExternalLink size={11} /> Avis Google
            </a>
          </div>

          {/* Résumé note globale */}
          {reviews.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-5 flex items-center gap-6">
              <div className="text-center">
                <p className="text-5xl font-bold text-white">
                  {(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)}
                </p>
                <div className="flex items-center justify-center gap-0.5 mt-1">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} size={14} className={s <= Math.round(reviews.reduce((a,r)=>a+r.rating,0)/reviews.length) ? 'fill-yellow-400 text-yellow-400' : 'text-zinc-600'} />
                  ))}
                </div>
                <p className="text-xs text-zinc-500 mt-1">{reviews.length} avis</p>
              </div>
              <div className="flex-1 space-y-1.5">
                {[5,4,3,2,1].map(star => {
                  const count = reviews.filter(r => r.rating === star).length
                  const pct = reviews.length ? Math.round((count / reviews.length) * 100) : 0
                  return (
                    <div key={star} className="flex items-center gap-2">
                      <span className="text-xs text-zinc-500 w-3">{star}</span>
                      <Star size={10} className="text-yellow-400 fill-yellow-400 shrink-0" />
                      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div className="h-full bg-yellow-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-zinc-600 w-6 text-right">{count}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Formulaire ajouter un avis */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-5">
            {reviewSubmitted ? (
              <div className="text-center py-4">
                <ThumbsUp size={32} className="text-primary-400 mx-auto mb-2" />
                <p className="text-white font-semibold">Merci pour votre avis !</p>
                <button onClick={() => setReviewSubmitted(false)} className="text-xs text-primary-400 mt-2 hover:underline">
                  Laisser un autre avis
                </button>
              </div>
            ) : (
              <form onSubmit={submitReview} className="space-y-4">
                <p className="font-semibold text-white text-sm">Donnez votre avis</p>

                {/* Étoiles interactives */}
                <div className="flex items-center gap-1">
                  {[1,2,3,4,5].map(s => (
                    <button
                      key={s}
                      type="button"
                      onMouseEnter={() => setHoverRating(s)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setReviewRating(s)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        size={28}
                        className={s <= (hoverRating || reviewRating)
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-zinc-600'}
                      />
                    </button>
                  ))}
                  {reviewRating > 0 && (
                    <span className="text-sm text-zinc-400 ml-2">
                      {['','Mauvais','Moyen','Bien','Très bien','Excellent'][reviewRating]}
                    </span>
                  )}
                </div>

                <input
                  type="text"
                  value={reviewerName}
                  onChange={e => setReviewerName(e.target.value)}
                  required
                  placeholder="Votre prénom"
                  maxLength={50}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition"
                />

                <textarea
                  value={reviewComment}
                  onChange={e => setReviewComment(e.target.value)}
                  placeholder="Votre commentaire (optionnel)"
                  rows={3}
                  maxLength={500}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition resize-none"
                />

                <button
                  type="submit"
                  disabled={!reviewRating || !reviewerName.trim() || submittingReview}
                  className="w-full bg-primary-500 hover:bg-primary-400 disabled:opacity-40 text-white font-semibold rounded-xl py-2.5 text-sm transition flex items-center justify-center gap-2"
                >
                  {submittingReview && <Loader2 size={15} className="animate-spin" />}
                  Publier mon avis
                </button>
              </form>
            )}
          </div>

          {/* Liste des avis */}
          {reviews.length === 0 ? (
            <div className="text-center py-8 text-zinc-500">
              <Star size={32} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm">Soyez le premier à laisser un avis !</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map(review => (
                <div key={review.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-semibold text-white text-sm">{review.reviewer_name}</p>
                      <div className="flex items-center gap-0.5 mt-0.5">
                        {[1,2,3,4,5].map(s => (
                          <Star key={s} size={12} className={s <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-zinc-700'} />
                        ))}
                      </div>
                    </div>
                    <span className="text-xs text-zinc-600">
                      {new Date(review.created_at).toLocaleDateString('fr-MA', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  {review.comment && (
                    <p className="text-sm text-zinc-400 leading-relaxed">{review.comment}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

      </main>

      <CartFab restaurantId={id} whatsapp={restaurant.whatsapp ?? restaurant.phone ?? process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT ?? null} restaurantName={restaurant.name} />
      <BottomNav />

      {/* WhatsApp Reservation Modal */}
      {showReserveModal && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowReserveModal(false)}>
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-white text-lg">Réserver via WhatsApp</h3>
              <button onClick={() => setShowReserveModal(false)} className="text-zinc-500 hover:text-white transition">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Nombre de personnes</label>
                <select
                  value={reservePersons}
                  onChange={e => setReservePersons(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#25D366]"
                >
                  {['1','2','3','4','5','6','7','8','9','10+'].map(n => (
                    <option key={n} value={n}>{n} {n === '1' ? 'personne' : 'personnes'}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date</label>
                <input
                  type="date"
                  value={reserveDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={e => setReserveDate(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#25D366] [color-scheme:dark]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Heure</label>
                <select
                  value={reserveTime}
                  onChange={e => setReserveTime(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#25D366]"
                >
                  {Array.from({length: 28}, (_, i) => {
                    const h = Math.floor(i / 2) + 10
                    const m = i % 2 === 0 ? '00' : '30'
                    return `${String(h).padStart(2,'0')}:${m}`
                  }).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Votre prénom <span className="text-zinc-600">(optionnel)</span></label>
                <input
                  type="text"
                  value={reserveName}
                  onChange={e => setReserveName(e.target.value)}
                  placeholder="Ex: Ahmed"
                  className="w-full bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[#25D366]"
                />
              </div>
            </div>

            <button
              disabled={!reserveDate}
              onClick={() => {
                const dateFormatted = reserveDate
                  ? new Date(reserveDate).toLocaleDateString('fr-MA', { weekday: 'long', day: 'numeric', month: 'long' })
                  : ''
                const nameStr = reserveName.trim() ? `, ${reserveName.trim()}` : ''
                const msg = `Bonjour ${restaurant.name}${nameStr} ! Je souhaite réserver une table pour ${reservePersons} personne(s) le ${dateFormatted} à ${reserveTime}. Merci !`
                const phone = (restaurant.whatsapp ?? restaurant.phone ?? process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT ?? '').replace(/[^0-9]/g, '')
                window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank')
                // Save reservation to Supabase
                fetch('/api/reservations', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    restaurant_id: id,
                    customer_name: reserveName || 'Client WhatsApp',
                    party_size: parseInt(reservePersons) || 2,
                    date: reserveDate,
                    time: reserveTime,
                    notes: 'Réservation via WhatsApp',
                  }),
                }).catch(() => {})
                setShowReserveModal(false)
              }}
              className="w-full mt-5 bg-[#25D366] hover:bg-[#20bc5a] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-2xl flex items-center justify-center gap-2 transition"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              Ouvrir WhatsApp
            </button>
            <p className="text-center text-xs text-zinc-600 mt-2">Sélectionnez une date pour continuer</p>
          </div>
        </div>
      )}
    </div>
  )
}
