'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import type { Restaurant, SlotAvailability } from '@/lib/database.types'
import { ArrowLeft, Calendar, Clock, Users, CheckCircle, Loader2, Phone, Mail, User } from 'lucide-react'

const DAY_NAMES = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const MONTH_NAMES = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']

function formatDate(date: Date) {
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`
}

function getNext14Days() {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    return d
  })
}

export default function ReservePage({ params }: { params: Promise<{ id: string; locale: string }> }) {
  const { id: restaurantId } = use(params)
  const router = useRouter()

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [slots, setSlots] = useState<SlotAvailability[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [selectedSlot, setSelectedSlot] = useState<SlotAvailability | null>(null)
  const [partySize, setPartySize] = useState(2)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [notes, setNotes] = useState('')

  const days = getNext14Days()
  const selectedDateStr = selectedDate.toISOString().split('T')[0]

  useEffect(() => {
    async function load() {
      const supabase = createClient()

      const [{ data: resto }, { data: availability }] = await Promise.all([
        supabase.from('restaurants').select('*').eq('id', restaurantId).single(),
        supabase.from('slot_availability').select('*').eq('restaurant_id', restaurantId),
      ])

      setRestaurant(resto as Restaurant | null)
      setSlots((availability as SlotAvailability[] | null) || [])
      setLoading(false)
    }
    load()
  }, [restaurantId])

  const slotsForDay = slots.filter(s =>
    s.reservation_date === selectedDateStr &&
    s.available_spots > 0
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedSlot) return
    setSubmitting(true)

    const supabase = createClient()
    const { error } = await supabase.from('reservations').insert({
      restaurant_id: restaurantId,
      time_slot_id: selectedSlot.time_slot_id,
      reservation_date: selectedDateStr,
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_email: customerEmail || null,
      party_size: partySize,
      notes: notes || null,
      status: 'pending',
    })

    if (error) {
      alert('Erreur lors de la réservation. Veuillez réessayer.')
      setSubmitting(false)
      return
    }

    setSuccess(true)
    setSubmitting(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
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

  if (success) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 bg-green-500/10 border border-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-50 mb-2">Réservation envoyée !</h2>
          <p className="text-zinc-400 mb-2">
            Votre demande de réservation chez <strong className="text-zinc-200">{restaurant.name}</strong> a bien été envoyée.
          </p>
          <p className="text-zinc-500 text-sm mb-6">
            {formatDate(selectedDate)} · {selectedSlot?.start_time?.slice(0, 5)} · {partySize} personne{partySize > 1 ? 's' : ''}
          </p>
          <p className="text-zinc-500 text-sm mb-6">
            Le restaurant vous contactera au <strong className="text-zinc-300">{customerPhone}</strong> pour confirmer.
          </p>
          <Link
            href={`/fr/restaurant/${restaurantId}`}
            className="inline-flex items-center gap-2 bg-primary-500 hover:bg-primary-400 text-white font-semibold rounded-xl px-6 py-3 transition-colors"
          >
            Retour au restaurant
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-zinc-950/90 backdrop-blur-sm border-b border-zinc-800 px-4 py-3 flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 rounded-lg hover:bg-zinc-800 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-semibold">Réserver une table</h1>
          <p className="text-zinc-400 text-xs">{restaurant.name}</p>
        </div>
      </div>

      <div className="max-w-xl mx-auto p-4 space-y-6">

        {/* Choix de la date */}
        <section>
          <h2 className="flex items-center gap-2 font-semibold text-zinc-200 mb-3">
            <Calendar className="w-4 h-4 text-primary-400" /> Choisir une date
          </h2>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {days.map(day => {
              const dateStr = day.toISOString().split('T')[0]
              const isSelected = dateStr === selectedDateStr
              const hasSlots = slots.some(s => s.reservation_date === dateStr && s.available_spots > 0)
              return (
                <button
                  key={dateStr}
                  onClick={() => { setSelectedDate(day); setSelectedSlot(null) }}
                  className={`flex-shrink-0 flex flex-col items-center px-4 py-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-primary-500 border-primary-500 text-white'
                      : hasSlots
                      ? 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-600'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'
                  }`}
                  disabled={!hasSlots && !isSelected}
                >
                  <span className="text-xs font-medium">{DAY_NAMES[day.getDay()]}</span>
                  <span className="text-lg font-bold leading-tight">{day.getDate()}</span>
                  <span className="text-xs">{MONTH_NAMES[day.getMonth()]}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Nombre de personnes */}
        <section>
          <h2 className="flex items-center gap-2 font-semibold text-zinc-200 mb-3">
            <Users className="w-4 h-4 text-primary-400" /> Nombre de personnes
          </h2>
          <div className="flex gap-2 flex-wrap">
            {[1,2,3,4,5,6,7,8].map(n => (
              <button
                key={n}
                onClick={() => setPartySize(n)}
                className={`w-12 h-12 rounded-xl border font-semibold transition-all ${
                  partySize === n
                    ? 'bg-primary-500 border-primary-500 text-white'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-600'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </section>

        {/* Créneaux disponibles */}
        <section>
          <h2 className="flex items-center gap-2 font-semibold text-zinc-200 mb-3">
            <Clock className="w-4 h-4 text-primary-400" /> Créneaux disponibles
          </h2>
          {slotsForDay.length === 0 ? (
            <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 text-center text-zinc-500 text-sm">
              Aucun créneau disponible ce jour.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {slotsForDay.map(slot => (
                <button
                  key={slot.time_slot_id}
                  onClick={() => setSelectedSlot(slot)}
                  className={`flex flex-col items-center p-3 rounded-xl border transition-all ${
                    selectedSlot?.time_slot_id === slot.time_slot_id
                      ? 'bg-primary-500/10 border-primary-500 text-primary-300'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-zinc-600'
                  }`}
                >
                  <span className="font-bold text-lg">{slot.start_time?.slice(0, 5)}</span>
                  <span className="text-xs text-zinc-500">{slot.available_spots} places dispo.</span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Formulaire client */}
        {selectedSlot && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="flex items-center gap-2 font-semibold text-zinc-200">
              <User className="w-4 h-4 text-primary-400" /> Vos coordonnées
            </h2>

            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Nom complet *</label>
              <input
                type="text"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                required
                placeholder="Ahmed El Mansouri"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">
                <Phone className="inline w-3.5 h-3.5 mr-1" />Téléphone *
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={e => setCustomerPhone(e.target.value)}
                required
                placeholder="+212 6XX XXX XXX"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">
                <Mail className="inline w-3.5 h-3.5 mr-1" />Email (optionnel)
              </label>
              <input
                type="email"
                value={customerEmail}
                onChange={e => setCustomerEmail(e.target.value)}
                placeholder="votre@email.com"
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1.5">Notes (allergies, occasion...)</label>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Anniversaire, allergie aux noix..."
                rows={2}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-zinc-50 placeholder-zinc-500 focus:outline-none focus:border-primary-500 transition-colors resize-none"
              />
            </div>

            {/* Récapitulatif */}
            <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 space-y-2 text-sm">
              <p className="font-semibold text-zinc-200">Récapitulatif</p>
              <div className="flex justify-between text-zinc-400">
                <span>Restaurant</span>
                <span className="text-zinc-200">{restaurant.name}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Date</span>
                <span className="text-zinc-200">{formatDate(selectedDate)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Heure</span>
                <span className="text-zinc-200">{selectedSlot.start_time?.slice(0, 5)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Personnes</span>
                <span className="text-zinc-200">{partySize}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white font-semibold rounded-xl py-3 transition-colors flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Envoi en cours...' : 'Confirmer la réservation'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
