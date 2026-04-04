'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { TrendingUp, Eye, Star, CalendarDays } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts'

type StatCard = { label: string; value: string; sub: string; icon: React.ReactNode; color: string }

const COLORS = ['#f97316', '#3b82f6', '#22c55e', '#a855f7', '#ec4899']

export default function DashboardAnalytics() {
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ reservations: 0, prevReservations: 0, reviews: 0, prevReviews: 0, avgRating: 0, views: 0 })
  const [reservationsByDay, setReservationsByDay] = useState<{ date: string; count: number }[]>([])
  const [ratingDist, setRatingDist] = useState<{ name: string; value: number }[]>([])

  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: resto } = await supabase.from('restaurants').select('id, rating, reviews_count').eq('owner_id', user.id).single()
      if (!resto) return
      setRestaurantId(resto.id)

      const now = new Date()
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString()

      const [
        { count: resCount },
        { count: prevResCount },
        { data: reviewsData },
        { count: viewCount },
      ] = await Promise.all([
        supabase.from('reservations').select('*', { count: 'exact', head: true }).eq('restaurant_id', resto.id).gte('created_at', thisMonthStart),
        supabase.from('reservations').select('*', { count: 'exact', head: true }).eq('restaurant_id', resto.id).gte('created_at', lastMonthStart).lt('created_at', thisMonthStart),
        supabase.from('reviews').select('rating, created_at').eq('restaurant_id', resto.id).gte('created_at', thisMonthStart),
        supabase.from('page_views').select('*', { count: 'exact', head: true }).eq('restaurant_id', resto.id).gte('created_at', thisMonthStart),
      ])

      setStats({
        reservations: resCount ?? 0,
        prevReservations: prevResCount ?? 0,
        reviews: reviewsData?.length ?? 0,
        prevReviews: 0,
        avgRating: resto.rating ?? 0,
        views: viewCount ?? 0,
      })

      // Distribution des notes
      const dist: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
      reviewsData?.forEach(r => { if (r.rating) dist[r.rating] = (dist[r.rating] || 0) + 1 })
      setRatingDist([1,2,3,4,5].map(s => ({ name: `${s}⭐`, value: dist[s] })))

      // Réservations par jour (30 derniers jours)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      const { data: resByDay } = await supabase.from('reservations').select('created_at').eq('restaurant_id', resto.id).gte('created_at', thirtyDaysAgo)
      const dayMap: Record<string, number> = {}
      resByDay?.forEach(r => {
        const d = new Date(r.created_at).toLocaleDateString('fr-MA', { day: '2-digit', month: '2-digit' })
        dayMap[d] = (dayMap[d] || 0) + 1
      })
      setReservationsByDay(Object.entries(dayMap).map(([date, count]) => ({ date, count })).slice(-14))

      setLoading(false)
    }
    load()
  }, [supabase])

  // Track page view
  useEffect(() => {
    if (!restaurantId) return
    // nothing to track on analytics page itself
  }, [restaurantId])

  function pct(current: number, prev: number): string {
    if (prev === 0) return current > 0 ? '+100%' : '—'
    const diff = Math.round(((current - prev) / prev) * 100)
    return diff >= 0 ? `+${diff}%` : `${diff}%`
  }

  const statCards: StatCard[] = [
    { label: 'Réservations ce mois', value: String(stats.reservations), sub: `${pct(stats.reservations, stats.prevReservations)} vs mois dernier`, icon: <CalendarDays size={18} />, color: 'text-blue-400' },
    { label: 'Avis reçus ce mois', value: String(stats.reviews), sub: 'Ce mois', icon: <Star size={18} />, color: 'text-yellow-400' },
    { label: 'Note moyenne', value: stats.avgRating > 0 ? stats.avgRating.toFixed(1) : '—', sub: '/5 étoiles', icon: <TrendingUp size={18} />, color: 'text-green-400' },
    { label: 'Vues de la page', value: String(stats.views), sub: 'Ce mois', icon: <Eye size={18} />, color: 'text-purple-400' },
  ]

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p className="text-zinc-400 text-sm mt-1">Performance de votre restaurant ce mois</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(s => (
          <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <div className={`${s.color} mb-2`}>{s.icon}</div>
            <div className="text-2xl font-bold text-white mb-1">{s.value}</div>
            <div className="text-xs text-zinc-500">{s.label}</div>
            <div className="text-[10px] text-zinc-600 mt-0.5">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Réservations par jour */}
      {reservationsByDay.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2"><CalendarDays size={16} className="text-primary-400" /> Réservations — 14 derniers jours</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={reservationsByDay} margin={{ top: 0, right: 0, left: -30, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="date" tick={{ fill: '#71717a', fontSize: 10 }} />
              <YAxis tick={{ fill: '#71717a', fontSize: 10 }} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '12px', color: '#fff' }} />
              <Bar dataKey="count" fill="#f97316" radius={[4, 4, 0, 0]} name="Réservations" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Distribution des notes */}
      {ratingDist.some(r => r.value > 0) && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <h2 className="font-semibold text-white mb-4 flex items-center gap-2"><Star size={16} className="text-yellow-400" /> Distribution des avis</h2>
          <div className="flex gap-6 items-center">
            <ResponsiveContainer width="50%" height={160}>
              <PieChart>
                <Pie data={ratingDist.filter(r => r.value > 0)} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value">
                  {ratingDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #27272a', borderRadius: '12px', color: '#fff' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1">
              {ratingDist.map((r, i) => (
                <div key={r.name} className="flex items-center gap-2 text-xs">
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-zinc-300">{r.name}</span>
                  <span className="text-zinc-500">{r.value} avis</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {reservationsByDay.length === 0 && ratingDist.every(r => r.value === 0) && (
        <div className="text-center py-16 text-zinc-500">
          <TrendingUp size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">Pas encore de données</p>
          <p className="text-xs mt-1">Les statistiques apparaîtront dès vos premières réservations</p>
        </div>
      )}
    </div>
  )
}
