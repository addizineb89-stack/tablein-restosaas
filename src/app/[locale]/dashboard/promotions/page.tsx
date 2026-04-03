'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Plus, Tag, Trash2, Clock } from 'lucide-react'

type Promo = {
  id: string
  title: string
  description: string | null
  promo_type: string
  discount_value: number | null
  start_date: string
  end_date: string
  status: string
}

type Restaurant = { id: string }

export default function DashboardPromotions() {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null)
  const [promos, setPromos] = useState<Promo[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    promo_type: 'special',
    discount_value: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    status: 'active',
  })

  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: resto } = await supabase.from('restaurants').select('id').eq('owner_id', user.id).single()
      if (resto) {
        setRestaurant(resto as Restaurant)
        const { data: p } = await supabase.from('promotions').select('*').eq('restaurant_id', resto.id).order('created_at', { ascending: false })
        if (p) setPromos(p as Promo[])
      }
      setLoading(false)
    }
    load()
  }, [supabase])

  async function savePromo() {
    if (!restaurant || !form.title || !form.end_date) return
    setSaving(true)
    const { data } = await supabase.from('promotions').insert({
      restaurant_id: restaurant.id,
      title: form.title,
      description: form.description || null,
      promo_type: form.promo_type,
      discount_value: form.discount_value ? parseInt(form.discount_value) : null,
      start_date: form.start_date,
      end_date: form.end_date,
      status: form.status,
    }).select().single()
    if (data) setPromos(prev => [data as Promo, ...prev])
    setSaving(false)
    setShowForm(false)
    setForm({ title: '', description: '', promo_type: 'special', discount_value: '', start_date: new Date().toISOString().split('T')[0], end_date: '', status: 'active' })
  }

  async function deletePromo(id: string) {
    await supabase.from('promotions').delete().eq('id', id)
    setPromos(prev => prev.filter(p => p.id !== id))
  }

  const statusColor: Record<string, string> = {
    active: 'bg-green-500/10 text-green-400 border-green-500/20',
    draft: 'bg-zinc-700/50 text-zinc-400 border-zinc-600',
    expired: 'bg-red-500/10 text-red-400 border-red-500/20',
  }

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Promotions</h1>
          <p className="text-zinc-400 text-sm mt-1">Créez des offres spéciales pour attirer plus de clients</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-primary-500 hover:bg-primary-400 text-white px-4 py-2 rounded-xl font-medium text-sm transition">
          <Plus size={16} /> Nouvelle promo
        </button>
      </div>

      {/* Formulaire création */}
      {showForm && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <h2 className="font-bold text-white mb-4 flex items-center gap-2"><Tag size={16} className="text-primary-400" /> Nouvelle promotion</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Titre *</label>
              <input value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))}
                placeholder="Ex: Happy Hour -30%, Menu du jour 59 MAD..."
                className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
              <textarea value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))}
                placeholder="Détails de l'offre..."
                rows={2}
                className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-500 resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Type</label>
                <select value={form.promo_type} onChange={e => setForm(f => ({...f, promo_type: e.target.value}))}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-500">
                  <option value="special">Offre spéciale</option>
                  <option value="percentage">Pourcentage (%)</option>
                  <option value="fixed_price">Prix fixe (MAD)</option>
                </select>
              </div>
              {form.promo_type !== 'special' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">{form.promo_type === 'percentage' ? 'Réduction (%)' : 'Prix (MAD)'}</label>
                  <input type="number" value={form.discount_value} onChange={e => setForm(f => ({...f, discount_value: e.target.value}))}
                    placeholder={form.promo_type === 'percentage' ? '20' : '59'}
                    className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date début *</label>
                <input type="date" value={form.start_date} onChange={e => setForm(f => ({...f, start_date: e.target.value}))}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-500 [color-scheme:dark]" />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date fin *</label>
                <input type="date" value={form.end_date} min={form.start_date} onChange={e => setForm(f => ({...f, end_date: e.target.value}))}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-500 [color-scheme:dark]" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Statut</label>
              <select value={form.status} onChange={e => setForm(f => ({...f, status: e.target.value}))}
                className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary-500">
                <option value="active">Active immédiatement</option>
                <option value="draft">Brouillon</option>
              </select>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={savePromo} disabled={saving || !form.title || !form.end_date}
                className="flex-1 bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white py-2.5 rounded-xl font-medium text-sm transition">
                {saving ? 'Enregistrement...' : 'Créer la promotion'}
              </button>
              <button onClick={() => setShowForm(false)} className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-sm transition">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Liste */}
      {promos.length === 0 && !showForm ? (
        <div className="text-center py-16 text-zinc-500">
          <Tag size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">Aucune promotion créée</p>
          <p className="text-xs mt-1">Créez votre première offre pour attirer plus de clients</p>
        </div>
      ) : (
        <div className="space-y-3">
          {promos.map(p => (
            <div key={p.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-white text-sm">{p.title}</h3>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${statusColor[p.status]}`}>{p.status}</span>
                </div>
                {p.description && <p className="text-xs text-zinc-500 mb-2">{p.description}</p>}
                <div className="flex items-center gap-3 text-xs text-zinc-600">
                  <span className="flex items-center gap-1"><Clock size={10} />{p.start_date} → {p.end_date}</span>
                  {p.promo_type === 'percentage' && p.discount_value && <span className="text-orange-400 font-medium">-{p.discount_value}%</span>}
                  {p.promo_type === 'fixed_price' && p.discount_value && <span className="text-orange-400 font-medium">{p.discount_value} MAD</span>}
                </div>
              </div>
              <button onClick={() => deletePromo(p.id)} className="p-2 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
