'use client'

import { useState, useEffect } from 'react'
import { Save, Loader2, Clock, Plus, Trash2, Store, Phone, MapPin, Tag, Search, Sparkles, Navigation } from 'lucide-react'
import { createClient } from '@/lib/supabase'

type Restaurant = {
  id: string
  name: string
  description: string | null
  phone: string | null
  whatsapp: string | null
  address: string | null
  city: string
  cuisine_tags: string[]
  avg_price_mad: number | null
  latitude: number | null
  longitude: number | null
}

type TimeSlot = {
  id: string
  day_of_week: number
  start_time: string
  end_time: string
  capacity: number
  is_active: boolean
}

const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
const CITIES = ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Tanger', 'Agadir', 'Meknès', 'Oujda']
const CUISINE_OPTIONS = ['Marocain', 'Burger', 'Pizza', 'Sushi', 'Libanais', 'Français', 'Italien', 'Mexicain', 'Végétarien', 'Fast Food']

export default function SettingsPage() {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [slots, setSlots] = useState<TimeSlot[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState<'info' | 'horaires'>('info')
  const [scrapeQuery, setScrapeQuery] = useState('')
  const [scraping, setScraping] = useState(false)
  const [scrapeError, setScrapeError] = useState<string | null>(null)
  const [geocoding, setGeocoding] = useState(false)
  const [geocodeMsg, setGeocodeMsg] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const [{ data: resto }, { data: slotsData }] = await Promise.all([
        supabase.from('restaurants').select('id, name, description, phone, whatsapp, address, city, cuisine_tags, avg_price_mad, latitude, longitude').eq('owner_id', user.id).single(),
        supabase.from('time_slots').select('*').order('day_of_week').order('start_time'),
      ])

      if (resto) setRestaurant(resto as Restaurant)
      if (slotsData) setSlots(slotsData as TimeSlot[])
      setLoading(false)
    }
    load()
  }, [])

  async function scrapeFromGoogle() {
    if (!scrapeQuery.trim()) return
    setScraping(true)
    setScrapeError(null)
    try {
      const res = await fetch('/api/apify/scrape-restaurant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: scrapeQuery }),
      })
      const data = await res.json()
      if (!res.ok) { setScrapeError(data.error ?? 'Erreur scraping'); setScraping(false); return }

      // Pré-remplir le formulaire avec les données récupérées
      setRestaurant(r => r ? {
        ...r,
        name: data.name ?? r.name,
        description: data.description ?? r.description,
        phone: data.phone ?? r.phone,
        address: data.address ?? r.address,
        city: data.city ?? r.city,
        cuisine_tags: data.cuisine_tags?.length ? data.cuisine_tags : r.cuisine_tags,
        avg_price_mad: data.avg_price_mad ?? r.avg_price_mad,
      } : r)

      setScrapeQuery('')
    } catch (e) {
      setScrapeError(String(e))
    }
    setScraping(false)
  }

  async function geocodeAddress() {
    if (!restaurant) return
    const q = [restaurant.address, restaurant.city].filter(Boolean).join(', ')
    if (!q.trim()) return
    setGeocoding(true)
    setGeocodeMsg(null)
    const res = await fetch(`/api/geocode?address=${encodeURIComponent(q)}`)
    const data = await res.json()
    if (data.lat) {
      setRestaurant(r => r ? { ...r, latitude: data.lat, longitude: data.lng } : r)
      setGeocodeMsg(`Position trouvée : ${data.lat.toFixed(5)}, ${data.lng.toFixed(5)}`)
    } else {
      setGeocodeMsg('Adresse introuvable. Vérifiez votre adresse.')
    }
    setGeocoding(false)
  }

  async function saveRestaurant() {
    if (!restaurant) return
    setSaving(true)
    const supabase = createClient()
    await supabase.from('restaurants').update({
      name: restaurant.name,
      description: restaurant.description,
      phone: restaurant.phone,
      whatsapp: restaurant.whatsapp,
      address: restaurant.address,
      city: restaurant.city,
      cuisine_tags: restaurant.cuisine_tags,
      avg_price_mad: restaurant.avg_price_mad,
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
    }).eq('id', restaurant.id)
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function toggleTag(tag: string) {
    if (!restaurant) return
    const tags = restaurant.cuisine_tags ?? []
    setRestaurant(r => r ? {
      ...r,
      cuisine_tags: tags.includes(tag) ? tags.filter(t => t !== tag) : [...tags, tag]
    } : r)
  }

  async function addSlot() {
    if (!restaurant) return
    const supabase = createClient()
    const { data } = await supabase.from('time_slots').insert({
      restaurant_id: restaurant.id,
      day_of_week: 1,
      start_time: '12:00',
      end_time: '14:30',
      capacity: 20,
    }).select().single()
    if (data) setSlots(prev => [...prev, data as TimeSlot])
  }

  async function updateSlot(id: string, field: string, value: string | number | boolean) {
    const supabase = createClient()
    await supabase.from('time_slots').update({ [field]: value }).eq('id', id)
    setSlots(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s))
  }

  async function deleteSlot(id: string) {
    if (!confirm('Supprimer ce créneau ?')) return
    const supabase = createClient()
    await supabase.from('time_slots').delete().eq('id', id)
    setSlots(prev => prev.filter(s => s.id !== id))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
      </div>
    )
  }

  if (!restaurant) return null

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white mb-1">Paramètres</h1>
        <p className="text-zinc-400 text-sm">Gérez les informations de votre restaurant</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1 w-fit">
        {[
          { id: 'info', label: 'Informations', icon: Store },
          { id: 'horaires', label: 'Horaires & Créneaux', icon: Clock },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id as 'info' | 'horaires')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
              activeTab === id ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'info' && (
        <div className="space-y-5">
        <div className="bg-gradient-to-r from-primary-500/10 to-purple-500/10 border border-primary-500/20 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={16} className="text-primary-400" />
            <span className="text-sm font-semibold text-white">Importer depuis Google Maps</span>
            <span className="text-xs bg-primary-500/20 text-primary-300 px-2 py-0.5 rounded-full">Apify AI</span>
          </div>
          <p className="text-xs text-zinc-400 mb-3">Recherchez votre restaurant sur Google Maps pour remplir automatiquement les informations.</p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                value={scrapeQuery}
                onChange={e => setScrapeQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && scrapeFromGoogle()}
                placeholder={`Ex: ${restaurant?.name ?? 'Restaurant'} ${restaurant?.city ?? 'Casablanca'}`}
                className="w-full bg-zinc-950/60 border border-zinc-700 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-primary-500 transition"
              />
            </div>
            <button
              onClick={scrapeFromGoogle}
              disabled={scraping || !scrapeQuery.trim()}
              className="bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 shrink-0"
            >
              {scraping ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {scraping ? 'Recherche...' : 'Importer'}
            </button>
          </div>
          {scrapeError && <p className="text-xs text-red-400 mt-2">{scrapeError}</p>}
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5 flex items-center gap-1.5">
              <Store size={12} /> Nom du restaurant
            </label>
            <input
              value={restaurant.name}
              onChange={e => setRestaurant(r => r ? { ...r, name: e.target.value } : r)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
            <textarea
              value={restaurant.description ?? ''}
              onChange={e => setRestaurant(r => r ? { ...r, description: e.target.value } : r)}
              rows={3}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition text-sm resize-none"
              placeholder="Décrivez votre restaurant..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <Phone size={12} /> Téléphone
              </label>
              <input
                value={restaurant.phone ?? ''}
                onChange={e => setRestaurant(r => r ? { ...r, phone: e.target.value } : r)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition text-sm"
                placeholder="+212 6XX XXX XXX"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">WhatsApp</label>
              <input
                value={restaurant.whatsapp ?? ''}
                onChange={e => setRestaurant(r => r ? { ...r, whatsapp: e.target.value } : r)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition text-sm"
                placeholder="+212 6XX XXX XXX"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5 flex items-center gap-1.5">
                <MapPin size={12} /> Ville
              </label>
              <select
                value={restaurant.city}
                onChange={e => setRestaurant(r => r ? { ...r, city: e.target.value } : r)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition text-sm"
              >
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Prix moyen (MAD)</label>
              <input
                type="number"
                value={restaurant.avg_price_mad ?? ''}
                onChange={e => setRestaurant(r => r ? { ...r, avg_price_mad: Number(e.target.value) } : r)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition text-sm"
                placeholder="150"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Adresse</label>
            <input
              value={restaurant.address ?? ''}
              onChange={e => setRestaurant(r => r ? { ...r, address: e.target.value } : r)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition text-sm"
              placeholder="Quartier, rue..."
            />
            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                onClick={geocodeAddress}
                disabled={geocoding}
                className="flex items-center gap-1.5 text-xs text-primary-400 hover:text-primary-300 bg-primary-500/10 border border-primary-500/20 px-3 py-1.5 rounded-lg transition disabled:opacity-50"
              >
                {geocoding ? <Loader2 size={11} className="animate-spin" /> : <Navigation size={11} />}
                {restaurant.latitude ? 'Mettre à jour la position' : 'Localiser sur la carte'}
              </button>
              {restaurant.latitude && (
                <span className="text-xs text-green-400 flex items-center gap-1">
                  <MapPin size={10} /> Position enregistrée
                </span>
              )}
            </div>
            {geocodeMsg && (
              <p className={`text-xs mt-1 ${geocodeMsg.includes('introuvable') ? 'text-red-400' : 'text-green-400'}`}>
                {geocodeMsg}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2 flex items-center gap-1.5">
              <Tag size={12} /> Type de cuisine
            </label>
            <div className="flex flex-wrap gap-2">
              {CUISINE_OPTIONS.map(tag => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                    (restaurant.cuisine_tags ?? []).includes(tag)
                      ? 'bg-primary-500/20 border-primary-500/50 text-primary-300'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-500'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={saveRestaurant}
            disabled={saving}
            className="w-full bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white py-2.5 rounded-xl font-medium transition flex items-center justify-center gap-2 text-sm"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {saved ? '✓ Sauvegardé !' : saving ? 'Sauvegarde...' : 'Sauvegarder les modifications'}
          </button>
        </div>
        </div>
      )}

      {activeTab === 'horaires' && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <p className="text-sm text-zinc-400">{slots.length} créneaux configurés</p>
            <button
              onClick={addSlot}
              className="flex items-center gap-2 bg-primary-500 hover:bg-primary-400 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
            >
              <Plus size={15} /> Ajouter un créneau
            </button>
          </div>

          {slots.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-10 text-center text-zinc-500">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p>Aucun créneau configuré.</p>
            </div>
          ) : (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-zinc-950/50 text-zinc-400 text-xs font-medium">
                  <tr>
                    <th className="px-4 py-3 text-left">Jour</th>
                    <th className="px-4 py-3 text-left">Début</th>
                    <th className="px-4 py-3 text-left">Fin</th>
                    <th className="px-4 py-3 text-left">Capacité</th>
                    <th className="px-4 py-3 text-left">Actif</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {slots.map(slot => (
                    <tr key={slot.id} className="hover:bg-zinc-800/20 transition-colors">
                      <td className="px-4 py-3">
                        <select
                          value={slot.day_of_week}
                          onChange={e => updateSlot(slot.id, 'day_of_week', Number(e.target.value))}
                          className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-white text-xs focus:outline-none focus:border-primary-500"
                        >
                          {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="time"
                          value={slot.start_time.slice(0, 5)}
                          onChange={e => updateSlot(slot.id, 'start_time', e.target.value)}
                          className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-white text-xs focus:outline-none focus:border-primary-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="time"
                          value={slot.end_time.slice(0, 5)}
                          onChange={e => updateSlot(slot.id, 'end_time', e.target.value)}
                          className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-white text-xs focus:outline-none focus:border-primary-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          value={slot.capacity}
                          onChange={e => updateSlot(slot.id, 'capacity', Number(e.target.value))}
                          min={1}
                          className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-white text-xs w-16 focus:outline-none focus:border-primary-500"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => updateSlot(slot.id, 'is_active', !slot.is_active)}
                          className={`w-9 h-5 rounded-full transition-colors relative ${slot.is_active ? 'bg-primary-500' : 'bg-zinc-700'}`}
                        >
                          <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${slot.is_active ? 'translate-x-4' : 'translate-x-0.5'}`} />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => deleteSlot(slot.id)}
                          className="text-zinc-600 hover:text-red-400 transition"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
