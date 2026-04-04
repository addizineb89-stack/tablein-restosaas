'use client'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import { Gift, Users, Plus, Trash2, ToggleLeft, ToggleRight, Trophy } from 'lucide-react'

type Reward = {
  id: string
  name: string
  description: string | null
  points_required: number
  is_active: boolean
}

type TopClient = {
  phone: string
  total_points: number
  visit_count: number
}

export default function DashboardFidelite() {
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [rewards, setRewards] = useState<Reward[]>([])
  const [topClients, setTopClients] = useState<TopClient[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', points_required: '' })
  const [saving, setSaving] = useState(false)
  const [totalMembers, setTotalMembers] = useState(0)
  const [totalPointsDistributed, setTotalPointsDistributed] = useState(0)

  const supabase = createClient()

  const loadData = useCallback(async (restoId: string) => {
    const [{ data: rewardsData }, { data: pointsData }] = await Promise.all([
      supabase.from('loyalty_rewards').select('*').eq('restaurant_id', restoId).order('points_required'),
      supabase.from('loyalty_points').select('phone, points').eq('restaurant_id', restoId),
    ])

    setRewards(rewardsData ?? [])

    // Aggregate points per client
    const clientMap: Record<string, { total: number; count: number }> = {}
    for (const row of pointsData ?? []) {
      if (!clientMap[row.phone]) clientMap[row.phone] = { total: 0, count: 0 }
      clientMap[row.phone].total += row.points
      clientMap[row.phone].count += 1
    }
    const clients = Object.entries(clientMap)
      .map(([phone, d]) => ({ phone, total_points: d.total, visit_count: d.count }))
      .sort((a, b) => b.total_points - a.total_points)
      .slice(0, 10)

    setTopClients(clients)
    setTotalMembers(Object.keys(clientMap).length)
    setTotalPointsDistributed((pointsData ?? []).reduce((s, r) => s + (r.points || 0), 0))
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: resto } = await supabase.from('restaurants').select('id').eq('owner_id', user.id).single()
      if (!resto) return
      setRestaurantId(resto.id)
      await loadData(resto.id)
    }
    init()
  }, [supabase, loadData])

  async function addReward() {
    if (!restaurantId || !form.name || !form.points_required) return
    setSaving(true)
    await supabase.from('loyalty_rewards').insert({
      restaurant_id: restaurantId,
      name: form.name,
      description: form.description || null,
      points_required: parseInt(form.points_required),
      is_active: true,
    })
    setForm({ name: '', description: '', points_required: '' })
    setShowForm(false)
    await loadData(restaurantId)
    setSaving(false)
  }

  async function toggleReward(id: string, current: boolean) {
    await supabase.from('loyalty_rewards').update({ is_active: !current }).eq('id', id)
    setRewards(prev => prev.map(r => r.id === id ? { ...r, is_active: !current } : r))
  }

  async function deleteReward(id: string) {
    if (!confirm('Supprimer cette récompense ?')) return
    await supabase.from('loyalty_rewards').delete().eq('id', id)
    setRewards(prev => prev.filter(r => r.id !== id))
  }

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Programme fidélité</h1>
        <p className="text-zinc-400 text-sm mt-1">Gérez les récompenses et suivez vos clients fidèles</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: 'Membres inscrits', value: totalMembers, icon: <Users size={18} />, color: 'text-blue-400' },
          { label: 'Points distribués', value: totalPointsDistributed.toLocaleString(), icon: <Gift size={18} />, color: 'text-primary-400' },
          { label: 'Récompenses actives', value: rewards.filter(r => r.is_active).length, icon: <Trophy size={18} />, color: 'text-yellow-400' },
        ].map(s => (
          <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <div className={`${s.color} mb-2`}>{s.icon}</div>
            <div className="text-2xl font-bold text-white">{s.value}</div>
            <div className="text-xs text-zinc-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Rewards management */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-white flex items-center gap-2"><Gift size={16} className="text-primary-400" /> Récompenses</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-1.5 bg-primary-500 hover:bg-primary-400 text-white text-xs font-semibold px-3 py-2 rounded-xl transition"
          >
            <Plus size={14} /> Ajouter
          </button>
        </div>

        {showForm && (
          <div className="bg-zinc-800/50 border border-zinc-700 rounded-xl p-4 mb-4 space-y-3">
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Nom de la récompense (ex: Thé offert)"
              className="w-full bg-zinc-800 border border-zinc-700 focus:border-primary-500 rounded-lg px-3 py-2.5 text-white text-sm outline-none"
            />
            <input
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              placeholder="Description (optionnel)"
              className="w-full bg-zinc-800 border border-zinc-700 focus:border-primary-500 rounded-lg px-3 py-2.5 text-white text-sm outline-none"
            />
            <input
              type="number"
              value={form.points_required}
              onChange={e => setForm(f => ({ ...f, points_required: e.target.value }))}
              placeholder="Points requis (ex: 200)"
              className="w-full bg-zinc-800 border border-zinc-700 focus:border-primary-500 rounded-lg px-3 py-2.5 text-white text-sm outline-none"
            />
            <div className="flex gap-2">
              <button
                onClick={addReward}
                disabled={saving || !form.name || !form.points_required}
                className="flex-1 bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white text-sm font-semibold py-2 rounded-lg transition"
              >
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
              <button
                onClick={() => setShowForm(false)}
                className="px-4 bg-zinc-700 hover:bg-zinc-600 text-white text-sm rounded-lg transition"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        {rewards.length === 0 ? (
          <p className="text-zinc-500 text-sm text-center py-6">Aucune récompense configurée</p>
        ) : (
          <div className="space-y-2">
            {rewards.map(r => (
              <div
                key={r.id}
                className={`flex items-center justify-between p-3 rounded-xl border ${
                  r.is_active ? 'bg-zinc-800/50 border-zinc-700' : 'bg-zinc-900 border-zinc-800 opacity-50'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-white text-sm truncate">{r.name}</p>
                  {r.description && <p className="text-xs text-zinc-500 truncate">{r.description}</p>}
                  <p className="text-xs text-primary-400 mt-0.5">{r.points_required} pts</p>
                </div>
                <div className="flex items-center gap-2 ml-3">
                  <button onClick={() => toggleReward(r.id, r.is_active)} className="text-zinc-400 hover:text-primary-400 transition">
                    {r.is_active ? <ToggleRight size={20} className="text-primary-400" /> : <ToggleLeft size={20} />}
                  </button>
                  <button onClick={() => deleteReward(r.id)} className="text-zinc-600 hover:text-red-400 transition">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top clients */}
      {topClients.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <h2 className="font-bold text-white mb-4 flex items-center gap-2">
            <Trophy size={16} className="text-yellow-400" /> Clients les plus fidèles
          </h2>
          <div className="space-y-2">
            {topClients.map((c, i) => (
              <div key={c.phone} className="flex items-center justify-between py-2 border-b border-zinc-800 last:border-0">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-zinc-600 w-5">#{i + 1}</span>
                  <div className="w-8 h-8 bg-primary-500/20 rounded-full flex items-center justify-center">
                    <Users size={14} className="text-primary-400" />
                  </div>
                  <div>
                    <p className="text-sm text-white font-medium">
                      {c.phone.replace(/(\+212)(\d{2})(\d{4})(\d{4})/, '$1 $2 $3 $4')}
                    </p>
                    <p className="text-xs text-zinc-500">{c.visit_count} action{c.visit_count > 1 ? 's' : ''}</p>
                  </div>
                </div>
                <span className="text-primary-400 font-bold text-sm">{c.total_points} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
