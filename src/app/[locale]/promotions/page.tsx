'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Clock, Tag, MapPin } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import BottomNav from '@/components/BottomNav'

type Promo = {
  id: string
  title: string
  description: string | null
  promo_type: string
  discount_value: number | null
  end_date: string
  image_url: string | null
  restaurant_id: string
  restaurants: {
    id: string
    name: string
    city: string
    image_url: string | null
  }
}

function daysLeft(dateStr: string): number {
  return Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
}

export default function PromotionsPage() {
  const params = useParams()
  const locale = (params?.locale as string) || 'fr'
  const [promos, setPromos] = useState<Promo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    const today = new Date().toISOString().split('T')[0]
    supabase.from('promotions')
      .select('id, title, description, promo_type, discount_value, end_date, image_url, restaurant_id, restaurants(id, name, city, image_url)')
      .eq('status', 'active')
      .lte('start_date', today)
      .gte('end_date', today)
      .order('end_date', { ascending: true })
      .limit(50)
      .then(({ data }) => { if (data) setPromos(data as unknown as Promo[]); setLoading(false) })
  }, [])

  return (
    <div className="min-h-screen bg-zinc-950 pb-24">
      <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-4 flex items-center gap-3">
        <Link href={`/${locale}/restaurants`} className="w-9 h-9 rounded-xl bg-zinc-800 flex items-center justify-center">
          <ArrowLeft size={18} className="text-zinc-400" />
        </Link>
        <h1 className="font-bold text-white text-lg flex items-center gap-2">🔥 Offres du moment</h1>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : promos.length === 0 ? (
          <div className="text-center py-20">
            <Tag size={48} className="mx-auto text-zinc-700 mb-4" />
            <h2 className="text-white font-semibold mb-2">Aucune promotion en cours</h2>
            <p className="text-zinc-500 text-sm">Revenez bientôt !</p>
          </div>
        ) : (
          <div className="space-y-3">
            {promos.map(p => {
              const days = daysLeft(p.end_date)
              return (
                <Link key={p.id} href={`/${locale}/restaurant/${p.restaurants?.id}`}
                  className="block bg-zinc-900 border border-zinc-800 hover:border-orange-500/30 rounded-2xl overflow-hidden transition">
                  <div className="flex gap-4 p-4">
                    <div className="w-16 h-16 bg-zinc-800 rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center">
                      {p.restaurants?.image_url
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={p.restaurants.image_url} alt={p.restaurants.name} className="w-full h-full object-cover" />
                        : <span className="text-2xl">🍽️</span>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-full">
                          🔥 PROMO
                        </span>
                        {days <= 3 && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-red-400 bg-red-500/10 px-2 py-0.5 rounded-full">
                            <Clock size={9} /> {days}j restant{days > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-white text-sm mb-1">{p.title}</h3>
                      {p.description && <p className="text-xs text-zinc-500 line-clamp-1 mb-1">{p.description}</p>}
                      <div className="flex items-center gap-2 text-xs text-zinc-600">
                        <span className="flex items-center gap-1"><MapPin size={9} />{p.restaurants?.name}</span>
                        <span>·</span>
                        <span>{p.restaurants?.city}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  )
}
