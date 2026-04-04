'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Search, MapPin, Star, ChevronRight, ArrowRight, UtensilsCrossed } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import BottomNav from '@/components/BottomNav'

const CITIES_CONFIG = [
  { name: 'Casablanca', slug: 'casablanca', emoji: '🏙️', cityName: 'Casablanca' },
  { name: 'Marrakech', slug: 'marrakech', emoji: '🌴', cityName: 'Marrakech' },
  { name: 'Rabat', slug: 'rabat', emoji: '🏛️', cityName: 'Rabat' },
  { name: 'Tanger', slug: 'tanger', emoji: '⚓', cityName: 'Tanger' },
  { name: 'Fès', slug: 'fes', emoji: '🕌', cityName: 'Fès' },
  { name: 'Agadir', slug: 'agadir', emoji: '🌊', cityName: 'Agadir' },
  { name: 'Meknès', slug: 'meknes', emoji: '🏰', cityName: 'Meknès' },
  { name: 'Essaouira', slug: 'essaouira', emoji: '🌬️', cityName: 'Essaouira' },
  { name: 'Kénitra', slug: 'kenitra', emoji: '🌿', cityName: 'Kénitra' },
  { name: 'Oujda', slug: 'oujda', emoji: '🌄', cityName: 'Oujda' },
  { name: 'Tétouan', slug: 'tetouan', emoji: '🏔️', cityName: 'Tétouan' },
  { name: 'El Jadida', slug: 'eljadida', emoji: '🏖️', cityName: 'El Jadida' },
]

const HOW_IT_WORKS = [
  { step: '1', icon: '🔍', title: 'Cherchez', desc: 'Trouvez le restaurant idéal par cuisine, budget ou quartier' },
  { step: '2', icon: '💬', title: 'Réservez', desc: 'Réservez en 1 clic via WhatsApp — aucune application à installer' },
  { step: '3', icon: '🍽️', title: 'Savourez', desc: 'Profitez de votre repas et laissez un avis pour aider la communauté' },
]

type Restaurant = {
  id: string
  name: string
  city: string
  image_url: string | null
  rating: number
  cuisine_tags: string[]
  avg_price_mad: number | null
}

type Promo = {
  id: string
  title: string
  description: string | null
  restaurant_id: string
  restaurants: { name: string; city: string }
}

export default function HomePage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const [search, setSearch] = useState('')
  const [topRestaurants, setTopRestaurants] = useState<Restaurant[]>([])
  const [promos, setPromos] = useState<Promo[]>([])
  const [cityCounts, setCityCounts] = useState<Record<string, number>>({})

  useEffect(() => {
    const supabase = createClient()
    supabase.from('restaurants').select('id, name, city, image_url, rating, cuisine_tags, avg_price_mad')
      .eq('is_active', true).order('rating', { ascending: false, nullsFirst: false }).limit(6)
      .then(({ data }) => { if (data) setTopRestaurants(data as Restaurant[]) })

    supabase.from('promotions').select('id, title, description, restaurant_id, restaurants(name, city)')
      .eq('status', 'active').lte('start_date', new Date().toISOString().split('T')[0])
      .gte('end_date', new Date().toISOString().split('T')[0]).limit(6)
      .then(({ data }) => { if (data) setPromos(data as unknown as Promo[]) })

    // Fetch real counts per city
    supabase.from('restaurants').select('city').eq('is_active', true)
      .then(({ data }) => {
        if (!data) return
        const counts: Record<string, number> = {}
        for (const r of data) {
          if (r.city) counts[r.city] = (counts[r.city] || 0) + 1
        }
        setCityCounts(counts)
      })
  }, [])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (search.trim()) window.location.href = `/${locale}/restaurants?q=${encodeURIComponent(search)}`
    else window.location.href = `/${locale}/restaurants`
  }

  return (
    <div className="min-h-screen bg-zinc-950 pb-24">
      {/* Hero */}
      <div className="relative bg-gradient-to-b from-zinc-900 to-zinc-950 px-4 pt-16 pb-20 text-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="relative max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-primary-500/10 border border-primary-500/20 rounded-full px-4 py-1.5 text-primary-400 text-xs font-medium mb-6">
            🇲🇦 La plateforme #1 des restaurants au Maroc
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 leading-tight">
            Trouvez votre<br />
            <span className="text-primary-400">restaurant idéal</span>
          </h1>
          <p className="text-zinc-400 text-lg mb-8">
            Réservez via WhatsApp, commandez en ligne, découvrez les meilleures adresses au Maroc.
          </p>
          <form onSubmit={handleSearch} className="flex gap-2 max-w-lg mx-auto">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Couscous, pizza, burger..."
                className="w-full bg-zinc-800 border border-zinc-700 rounded-2xl pl-11 pr-4 py-3.5 text-white placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition"
              />
            </div>
            <button type="submit" className="bg-primary-500 hover:bg-primary-400 text-white px-6 py-3.5 rounded-2xl font-semibold transition">
              <Search size={18} />
            </button>
          </form>
          <div className="flex items-center justify-center gap-6 mt-6 text-xs text-zinc-500">
            <span>✓ Gratuit</span>
            <span>✓ Sans inscription</span>
            <span>✓ Réservation WhatsApp</span>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 space-y-12 py-8">

        {/* Villes */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Explorez par ville</h2>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {CITIES_CONFIG.map(city => {
              const count = cityCounts[city.cityName] ?? 0
              const label = count > 0 ? `${count} resto${count > 1 ? 's' : ''}` : '...'
              return (
              <Link
                key={city.slug}
                href={`/${locale}/restaurants?city=${city.slug}`}
                className="bg-zinc-900 border border-zinc-800 hover:border-primary-500/40 rounded-2xl p-3 text-center transition group"
              >
                <div className="text-3xl mb-2">{city.emoji}</div>
                <p className="text-white text-xs font-semibold group-hover:text-primary-400 transition">{city.name}</p>
                <p className="text-zinc-600 text-[10px] mt-0.5">{label}</p>
              </Link>
            )})}

          </div>
        </section>

        {/* Promos actives */}
        {promos.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                🔥 Offres du moment
              </h2>
              <Link href={`/${locale}/promotions`} className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1">Voir tout <ChevronRight size={12} /></Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {promos.map(p => (
                <div key={p.id} className="flex-none w-64 bg-gradient-to-br from-orange-500/10 to-red-500/10 border border-orange-500/20 rounded-2xl p-4">
                  <div className="text-xs font-bold text-orange-400 mb-1">🔥 PROMO</div>
                  <p className="font-bold text-white text-sm mb-1 line-clamp-2">{p.title}</p>
                  {p.description && <p className="text-xs text-zinc-400 mb-2 line-clamp-2">{p.description}</p>}
                  <p className="text-xs text-zinc-500">{p.restaurants?.name} · {p.restaurants?.city}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Comment ça marche */}
        <section>
          <h2 className="text-xl font-bold text-white mb-6 text-center">Comment ça marche ?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {HOW_IT_WORKS.map(step => (
              <div key={step.step} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center">
                <div className="text-4xl mb-3">{step.icon}</div>
                <div className="w-6 h-6 bg-primary-500 rounded-full flex items-center justify-center text-white text-xs font-bold mx-auto mb-3">{step.step}</div>
                <h3 className="font-bold text-white mb-2">{step.title}</h3>
                <p className="text-zinc-500 text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Restaurants tendance */}
        {topRestaurants.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Restaurants tendance</h2>
              <Link href={`/${locale}/restaurants`} className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1">Voir tout <ArrowRight size={12} /></Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {topRestaurants.map(r => (
                <Link key={r.id} href={`/${locale}/restaurant/${r.id}`}
                  className="bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-2xl overflow-hidden transition group">
                  <div className="aspect-video bg-zinc-800 relative overflow-hidden">
                    {r.image_url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={r.image_url} alt={r.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                      : <div className="w-full h-full flex items-center justify-center"><UtensilsCrossed size={32} className="text-zinc-700" /></div>
                    }
                    {r.rating > 0 && (
                      <div className="absolute top-2 right-2 bg-black/60 text-yellow-400 text-xs font-bold px-2 py-1 rounded-lg flex items-center gap-1">
                        <Star size={10} fill="currentColor" />{r.rating}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-white mb-1">{r.name}</h3>
                    <div className="flex items-center justify-between text-xs text-zinc-500">
                      <span className="flex items-center gap-1"><MapPin size={10} />{r.city}</span>
                      {r.avg_price_mad && <span>~{r.avg_price_mad} MAD</span>}
                    </div>
                    {(r.cuisine_tags || []).length > 0 && (
                      <div className="mt-2">
                        <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">{r.cuisine_tags[0]}</span>
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* CTA restaurateur */}
        <section className="bg-gradient-to-r from-primary-500/10 to-orange-500/10 border border-primary-500/20 rounded-3xl p-8 text-center">
          <div className="text-4xl mb-3">🍽️</div>
          <h2 className="text-2xl font-bold text-white mb-2">Vous êtes restaurateur ?</h2>
          <p className="text-zinc-400 mb-6 max-w-md mx-auto">
            Rejoignez Tablein et commencez à recevoir des réservations et commandes en ligne dès aujourd'hui. C'est gratuit.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href={`/${locale}/auth/register`}
              className="bg-primary-500 hover:bg-primary-400 text-white px-8 py-3 rounded-2xl font-semibold transition inline-flex items-center gap-2">
              Créer mon compte gratuit <ArrowRight size={16} />
            </Link>
            <Link href={`/${locale}/pricing`}
              className="bg-zinc-800 hover:bg-zinc-700 text-white px-8 py-3 rounded-2xl font-semibold transition">
              Voir les tarifs
            </Link>
          </div>
        </section>
      </div>

      <BottomNav />
    </div>
  )
}
