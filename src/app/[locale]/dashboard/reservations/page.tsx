'use client'

import { useState, useEffect } from 'react'
import { CalendarDays, Search, Filter, Loader2, Clock, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase'

type Reservation = {
  id: string
  customer_name: string
  customer_phone: string
  customer_email: string | null
  reservation_date: string
  party_size: number
  status: 'pending' | 'confirmed' | 'cancelled' | 'no_show' | 'completed'
  notes: string | null
  created_at: string
  time_slots: { start_time: string; end_time: string } | null
}

const STATUS_CONFIG = {
  pending:   { label: 'En attente',  classes: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
  confirmed: { label: 'Confirmée',   classes: 'bg-green-500/10 text-green-400 border-green-500/20' },
  cancelled: { label: 'Annulée',     classes: 'bg-red-500/10 text-red-400 border-red-500/20' },
  no_show:   { label: 'Absent',      classes: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20' },
  completed: { label: 'Terminée',    classes: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
}

const FILTERS = ['Toutes', 'pending', 'confirmed', 'cancelled', 'completed']

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('Toutes')

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: resto } = await supabase.from('restaurants').select('id').eq('owner_id', user.id).single()
      if (!resto) { setLoading(false); return }

      const restoId = (resto as { id: string }).id
      setRestaurantId(restoId)

      const { data } = await supabase
        .from('reservations')
        .select('*, time_slots(start_time, end_time)')
        .eq('restaurant_id', restoId)
        .order('reservation_date', { ascending: false })
        .order('created_at', { ascending: false })

      setReservations((data as Reservation[] | null) ?? [])
      setLoading(false)
    }
    load()
  }, [])

  async function updateStatus(id: string, status: string) {
    const supabase = createClient()
    await supabase.from('reservations').update({ status }).eq('id', id)
    setReservations(prev => prev.map(r => r.id === id ? { ...r, status: status as Reservation['status'] } : r))
  }

  const filtered = reservations.filter(r => {
    const matchSearch = r.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      r.customer_phone.includes(search)
    const matchStatus = statusFilter === 'Toutes' || r.status === statusFilter
    return matchSearch && matchStatus
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white mb-1">Réservations</h1>
        <p className="text-zinc-400 text-sm">{reservations.length} réservations au total</p>
      </div>

      {/* Filtres */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 h-4 w-4" />
          <input
            type="text"
            placeholder="Rechercher par nom ou téléphone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-primary-500 transition"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Filter size={16} className="text-zinc-500 self-center" />
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                statusFilter === f ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              {f === 'Toutes' ? 'Toutes' : STATUS_CONFIG[f as keyof typeof STATUS_CONFIG]?.label ?? f}
            </button>
          ))}
        </div>
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center text-zinc-500">
          <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>Aucune réservation trouvée.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => {
            const cfg = STATUS_CONFIG[r.status]
            return (
              <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5 hover:border-zinc-700 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-primary-500/10 rounded-xl flex items-center justify-center shrink-0">
                      <CalendarDays size={18} className="text-primary-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-white">{r.customer_name}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.classes}`}>
                          {cfg.label}
                        </span>
                      </div>
                      <div className="text-sm text-zinc-400 mt-0.5">{r.customer_phone}</div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-zinc-500">
                        <span className="flex items-center gap-1">
                          <CalendarDays size={11} />
                          {r.reservation_date}
                        </span>
                        {r.time_slots && (
                          <span className="flex items-center gap-1">
                            <Clock size={11} />
                            {r.time_slots.start_time.slice(0, 5)}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Users size={11} />
                          {r.party_size} pers.
                        </span>
                      </div>
                      {r.notes && <p className="text-xs text-zinc-600 mt-1 italic">"{r.notes}"</p>}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 flex-wrap sm:shrink-0">
                    {r.status === 'pending' && (
                      <>
                        <button
                          onClick={() => updateStatus(r.id, 'confirmed')}
                          className="px-3 py-1.5 text-xs bg-green-500/10 hover:bg-green-500/20 text-green-400 rounded-lg transition font-medium"
                        >
                          Confirmer
                        </button>
                        <button
                          onClick={() => updateStatus(r.id, 'cancelled')}
                          className="px-3 py-1.5 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition font-medium"
                        >
                          Annuler
                        </button>
                      </>
                    )}
                    {r.status === 'confirmed' && (
                      <>
                        <button
                          onClick={() => updateStatus(r.id, 'completed')}
                          className="px-3 py-1.5 text-xs bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition font-medium"
                        >
                          Terminer
                        </button>
                        <button
                          onClick={() => updateStatus(r.id, 'no_show')}
                          className="px-3 py-1.5 text-xs bg-zinc-700/50 hover:bg-zinc-700 text-zinc-400 rounded-lg transition font-medium"
                        >
                          Absent
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {restaurantId && (
        <p className="text-xs text-zinc-600 text-center">
          Page de réservation publique :{' '}
          <a href={`/fr/restaurant/${restaurantId}/reserve`} target="_blank" className="text-primary-500 hover:underline">
            /fr/restaurant/{restaurantId}/reserve
          </a>
        </p>
      )}
    </div>
  )
}
