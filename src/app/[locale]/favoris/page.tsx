'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Heart, ArrowLeft, UtensilsCrossed, Star, MapPin, Phone } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import BottomNav from '@/components/BottomNav'

type Restaurant = {
  id: string
  name: string
  city: string
  image_url: string | null
  rating: number
  cuisine_tags: string[]
  avg_price_mad: number | null
  phone: string | null
  whatsapp: string | null
}

export default function FavorisPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const [favorites, setFavorites] = useState<Restaurant[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const ids: string[] = JSON.parse(localStorage.getItem('tablein_favorites') || '[]')
    if (ids.length === 0) { setLoading(false); return }
    const supabase = createClient()
    supabase.from('restaurants').select('id, name, city, image_url, rating, cuisine_tags, avg_price_mad, phone, whatsapp')
      .in('id', ids).eq('is_active', true)
      .then(({ data }) => { if (data) setFavorites(data as Restaurant[]); setLoading(false) })
  }, [])

  function removeFavorite(id: string) {
    const ids: string[] = JSON.parse(localStorage.getItem('tablein_favorites') || '[]')
    const updated = ids.filter(i => i !== id)
    localStorage.setItem('tablein_favorites', JSON.stringify(updated))
    setFavorites(prev => prev.filter(r => r.id !== id))
  }

  return (
    <div className="min-h-screen bg-zinc-950 pb-24">
      <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-4 flex items-center gap-3">
        <Link href={`/${locale}/restaurants`} className="w-9 h-9 rounded-xl bg-zinc-800 flex items-center justify-center">
          <ArrowLeft size={18} className="text-zinc-400" />
        </Link>
        <h1 className="font-bold text-white text-lg flex items-center gap-2">
          <Heart size={20} className="text-red-400 fill-red-400" /> Mes favoris
        </h1>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : favorites.length === 0 ? (
          <div className="text-center py-20">
            <Heart size={48} className="mx-auto text-zinc-700 mb-4" />
            <h2 className="text-white font-semibold mb-2">Aucun favori</h2>
            <p className="text-zinc-500 text-sm mb-6">Explorez les restaurants et cliquez sur ❤️ pour les ajouter.</p>
            <Link href={`/${locale}/restaurants`} className="bg-primary-500 hover:bg-primary-400 text-white px-6 py-2.5 rounded-xl font-medium text-sm transition inline-block">
              Explorer les restaurants
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-zinc-500 mb-4">{favorites.length} restaurant(s) sauvegardé(s)</p>
            {favorites.map(r => (
              <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden flex gap-3">
                <Link href={`/${locale}/restaurant/${r.id}`} className="w-24 h-24 bg-zinc-800 flex-shrink-0 overflow-hidden">
                  {r.image_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={r.image_url} alt={r.name} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center"><UtensilsCrossed size={24} className="text-zinc-700" /></div>
                  }
                </Link>
                <div className="flex-1 min-w-0 p-3">
                  <Link href={`/${locale}/restaurant/${r.id}`}>
                    <h3 className="font-bold text-white text-sm mb-1">{r.name}</h3>
                  </Link>
                  <div className="flex items-center gap-3 text-xs text-zinc-500 mb-2">
                    <span className="flex items-center gap-1"><MapPin size={10} />{r.city}</span>
                    {r.rating > 0 && <span className="flex items-center gap-1 text-yellow-400"><Star size={10} fill="currentColor" />{r.rating}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    {r.phone && (
                      <a href={`tel:${r.phone}`} className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400 hover:text-white transition">
                        <Phone size={13} />
                      </a>
                    )}
                    <button onClick={() => removeFavorite(r.id)} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition" title="Retirer des favoris">
                      <Heart size={13} className="fill-red-400" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  )
}
