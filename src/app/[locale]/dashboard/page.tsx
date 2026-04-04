'use client'

import { useState, useEffect } from 'react'
import { TrendingUp, Users, CalendarCheck, ChevronRight, Clock, Loader2, AlertCircle, ExternalLink, Copy, Check, Gift, Eye, Phone, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import type { Reservation } from '@/lib/database.types'

const STATUS_CONFIG = {
  pending:   { label: 'En attente',  classes: 'bg-yellow-500/10 text-yellow-400' },
  confirmed: { label: 'Confirmée',   classes: 'bg-green-500/10 text-green-400' },
  cancelled: { label: 'Annulée',     classes: 'bg-red-500/10 text-red-400' },
  no_show:   { label: 'Absent',      classes: 'bg-zinc-500/10 text-zinc-400' },
  completed: { label: 'Terminée',    classes: 'bg-blue-500/10 text-blue-400' },
}

type ReservationWithSlot = Reservation & {
  time_slots: { start_time: string; end_time: string } | null
}

type DashboardStats = {
  today: { reservations: number; guests: number; confirmed: number }
  month: { reservations: number; guests: number }
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `Il y a ${mins} min`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `Il y a ${hrs}h`
  return `Il y a ${Math.floor(hrs / 24)}j`
}

export default function DashboardOverview() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [reservations, setReservations] = useState<ReservationWithSlot[]>([])
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [restaurantName, setRestaurantName] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [contactStats, setContactStats] = useState<{ views: number; whatsapp: number; calls: number } | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: restaurant } = await supabase
        .from('restaurants')
        .select('id, name')
        .eq('owner_id', user.id)
        .single()

      if (!restaurant) {
        setError('Aucun restaurant trouvé pour ce compte.')
        setLoading(false)
        return
      }

      const restoId = (restaurant as { id: string; name: string }).id
      const restoName = (restaurant as { id: string; name: string }).name
      setRestaurantId(restoId)
      setRestaurantName(restoName)

      const today = new Date().toISOString().split('T')[0]
      const monthStart = today.slice(0, 7) + '-01'

      const [
        { data: todayRes },
        { data: monthRes },
        { data: recentRes },
      ] = await Promise.all([
        supabase.from('reservations')
          .select('id, party_size, status')
          .eq('restaurant_id', restoId)
          .eq('reservation_date', today),
        supabase.from('reservations')
          .select('id, party_size, status')
          .eq('restaurant_id', restoId)
          .gte('reservation_date', monthStart),
        supabase.from('reservations')
          .select('*, time_slots(start_time, end_time)')
          .eq('restaurant_id', restoId)
          .order('created_at', { ascending: false })
          .limit(10),
      ])

      const todayList = (todayRes as { id: string; party_size: number; status: string }[] | null) ?? []
      const monthList = (monthRes as { id: string; party_size: number; status: string }[] | null) ?? []

      setStats({
        today: {
          reservations: todayList.length,
          guests: todayList.reduce((s, r) => s + r.party_size, 0),
          confirmed: todayList.filter(r => r.status === 'confirmed').length,
        },
        month: {
          reservations: monthList.length,
          guests: monthList.reduce((s, r) => s + r.party_size, 0),
        },
      })
      setReservations((recentRes as ReservationWithSlot[] | null) ?? [])

      // Fetch contact stats from analytics_events
      try {
        const res = await fetch(`/api/track?restaurant_id=${restoId}`)
        if (res.ok) {
          const data = await res.json()
          const m = data.this_month ?? {}
          setContactStats({ views: m.page_view ?? 0, whatsapp: m.whatsapp_click ?? 0, calls: m.call_click ?? 0 })
        }
      } catch { /* table may not exist yet */ }

      setLoading(false)
    }
    load()
  }, [])

  async function updateStatus(id: string, status: string) {
    await fetch('/api/reservations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    setReservations(prev =>
      prev.map(r => r.id === id ? { ...r, status: status as Reservation['status'] } : r)
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-400">
        <AlertCircle className="w-5 h-5 flex-shrink-0" />
        {error}
      </div>
    )
  }

  const STATS_CARDS = [
    {
      label: "Réservations aujourd'hui",
      value: stats?.today.reservations ?? 0,
      icon: CalendarCheck,
      sub: `${stats?.today.confirmed ?? 0} confirmées`,
      positive: true,
    },
    {
      label: 'Convives aujourd\'hui',
      value: stats?.today.guests ?? 0,
      icon: Users,
      sub: 'personnes attendues',
      positive: true,
    },
    {
      label: 'Réservations ce mois',
      value: stats?.month.reservations ?? 0,
      icon: TrendingUp,
      sub: `${stats?.month.guests ?? 0} convives au total`,
      positive: true,
    },
  ]

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
  const menuUrl = `${baseUrl}/fr/restaurant/${restaurantId}`
  const reserveUrl = `${baseUrl}/fr/restaurant/${restaurantId}/reserve`

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white mb-1">Dashboard</h1>
        <p className="text-zinc-400 text-sm">Bienvenue — voici le résumé de <span className="text-white font-medium">{restaurantName}</span>.</p>
      </div>

      {/* Free launch banner */}
      <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20 rounded-2xl p-4 flex items-center gap-3">
        <Gift size={20} className="text-green-400 flex-shrink-0" />
        <div>
          <p className="text-green-400 font-semibold text-sm">Tablein est gratuit pendant la phase de lancement</p>
          <p className="text-zinc-500 text-xs mt-0.5">Profitez de toutes les fonctionnalités sans aucun engagement ni carte bancaire.</p>
        </div>
      </div>

      {/* Contact stats from Tablein */}
      {contactStats !== null && (
        <div>
          <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-3">Ce mois via Tablein</h2>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Vues de page', value: contactStats.views, icon: Eye, color: 'text-purple-400', bg: 'bg-purple-500/10' },
              { label: 'Clics WhatsApp', value: contactStats.whatsapp, icon: MessageCircle, color: 'text-[#25D366]', bg: 'bg-[#25D366]/10' },
              { label: 'Appels', value: contactStats.calls, icon: Phone, color: 'text-blue-400', bg: 'bg-blue-500/10' },
            ].map(s => (
              <div key={s.label} className={`${s.bg} border border-zinc-800 rounded-2xl p-4 text-center`}>
                <s.icon size={20} className={`${s.color} mx-auto mb-2`} />
                <p className="text-2xl font-bold text-white">{s.value}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
          {(contactStats.views + contactStats.whatsapp + contactStats.calls) === 0 && (
            <p className="text-xs text-zinc-600 mt-2">Les statistiques de contact apparaîtront dès que des visiteurs verront votre page.</p>
          )}
        </div>
      )}


      {/* Liens publics */}
      {restaurantId && (
        <div className="bg-gradient-to-r from-primary-500/10 to-purple-500/10 border border-primary-500/20 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3">🔗 Liens publics de votre restaurant</h3>
          <div className="space-y-2">
            {[
              { label: 'Page menu & commandes', url: menuUrl, key: 'menu' },
              { label: 'Page de réservation', url: reserveUrl, key: 'reserve' },
            ].map(({ label, url, key }) => (
              <div key={key} className="flex items-center gap-2 bg-zinc-900/60 rounded-xl px-4 py-2.5">
                <span className="text-xs text-zinc-400 flex-1 truncate">{label}: <span className="text-zinc-300">{url}</span></span>
                <button
                  onClick={() => copyToClipboard(url, key)}
                  className="text-zinc-500 hover:text-primary-400 transition shrink-0"
                  title="Copier"
                >
                  {copied === key ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                </button>
                <a href={url} target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-primary-400 transition shrink-0">
                  <ExternalLink size={14} />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* QR Code */}
      {restaurantId && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-6">
          <div className="bg-white p-3 rounded-2xl shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(menuUrl)}&bgcolor=ffffff&color=000000&qzone=1`}
              alt="QR Code restaurant"
              width={160}
              height={160}
              className="rounded-xl"
            />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h3 className="font-bold text-white text-lg mb-1">Votre QR Code</h3>
            <p className="text-zinc-400 text-sm mb-4">Imprimez ce QR code et placez-le sur vos tables. Les clients scannent et commandent directement.</p>
            <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
              <a
                href={`https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(menuUrl)}&bgcolor=ffffff&color=000000&qzone=2`}
                download="qr-code-restaurant.png"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-primary-500 hover:bg-primary-400 transition text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2"
              >
                ⬇ Télécharger (haute qualité)
              </a>
              <a
                href={menuUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-zinc-700 hover:bg-zinc-800 transition text-zinc-300 px-4 py-2 rounded-xl text-sm font-medium"
              >
                Voir la page client
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {STATS_CARDS.map((stat, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 relative overflow-hidden group hover:border-zinc-700 transition">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <stat.icon size={80} className="text-primary-500" />
            </div>
            <div className="p-2 bg-zinc-800 rounded-lg w-fit mb-4">
              <stat.icon size={20} className="text-primary-500" />
            </div>
            <h3 className="text-zinc-400 text-sm font-medium mb-1">{stat.label}</h3>
            <p className="text-3xl font-bold text-white">{stat.value}</p>
            <p className="text-zinc-500 text-xs mt-1">{stat.sub}</p>
          </div>
        ))}
      </div>

      {/* Réservations récentes */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Réservations récentes</h2>
          {restaurantId && (
            <Link
              href={`/fr/dashboard/reservations`}
              className="text-sm font-medium text-primary-500 hover:text-primary-400 transition flex items-center gap-1"
            >
              Voir tout <ChevronRight size={16} />
            </Link>
          )}
        </div>

        {reservations.length === 0 ? (
          <div className="p-12 text-center text-zinc-500">
            <CalendarCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>Aucune réservation pour le moment.</p>
            <p className="text-xs mt-1">Les nouvelles réservations apparaîtront ici.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-zinc-950/50 text-zinc-400 font-medium">
                <tr>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Créneau</th>
                  <th className="px-6 py-4">Personnes</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4">Actions</th>
                  <th className="px-6 py-4">Reçu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {reservations.map(r => {
                  const cfg = STATUS_CONFIG[r.status] ?? STATUS_CONFIG.pending
                  return (
                    <tr key={r.id} className="hover:bg-zinc-800/20 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-white">{r.customer_name}</div>
                        <div className="text-zinc-500 text-xs">{r.customer_phone}</div>
                      </td>
                      <td className="px-6 py-4 text-zinc-300">{r.reservation_date}</td>
                      <td className="px-6 py-4 text-zinc-300 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                        {r.time_slots?.start_time?.slice(0, 5) ?? '—'}
                      </td>
                      <td className="px-6 py-4 text-zinc-300">{r.party_size} pers.</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-xs font-bold rounded-full ${cfg.classes}`}>
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {r.status === 'pending' && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => updateStatus(r.id, 'confirmed')}
                              className="px-2.5 py-1 text-xs bg-green-500/10 hover:bg-green-500/20 text-green-400 rounded-lg transition-colors"
                            >
                              Confirmer
                            </button>
                            <button
                              onClick={() => updateStatus(r.id, 'cancelled')}
                              className="px-2.5 py-1 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors"
                            >
                              Annuler
                            </button>
                          </div>
                        )}
                        {r.status === 'confirmed' && (
                          <button
                            onClick={() => updateStatus(r.id, 'completed')}
                            className="px-2.5 py-1 text-xs bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors"
                          >
                            Terminer
                          </button>
                        )}
                      </td>
                      <td className="px-6 py-4 text-zinc-500 text-xs">{timeAgo(r.created_at)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
