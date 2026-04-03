'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import { CheckCircle, Clock, AlertCircle, Loader2, Phone, MessageCircle, RefreshCw, ChevronDown } from 'lucide-react'

type RestaurantRow = {
  id: string
  name: string
  phone: string | null
  whatsapp: string | null
  city: string
  is_active: boolean
  created_at: string
  subscriptions: {
    status: string
    current_period_end: string | null
    trial_ends_at: string | null
    plan_id: string
  }[] | null
}

const PLAN_PRICES: Record<string, number> = { starter: 299, pro: 599, enterprise: 999 }
const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  active:    { label: '✓ Actif',         color: 'text-green-400' },
  trial:     { label: '⏳ Essai',         color: 'text-yellow-400' },
  past_due:  { label: '⚠ Impayé',        color: 'text-red-400' },
  cancelled: { label: '✗ Annulé',        color: 'text-zinc-500' },
  none:      { label: '— Sans abonnement', color: 'text-zinc-600' },
}

const WHATSAPP_TEMPLATE = (name: string, plan: string, price: number, expiry: string) =>
  `Bonjour ! Votre abonnement Tablein *${plan.toUpperCase()}* (${price} MAD/mois) a été activé pour *${name}*. Il expire le ${expiry}. Merci 🙏`

export default function AdminSubscriptionsPage() {
  const [secret, setSecret] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [restaurants, setRestaurants] = useState<RestaurantRow[]>([])
  const [loading, setLoading] = useState(false)
  const [activating, setActivating] = useState<string | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<Record<string, string>>({})
  const [filter, setFilter] = useState<'all' | 'trial' | 'active' | 'expired'>('all')

  async function loadData() {
    setLoading(true)
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { data } = await supabase
      .from('restaurants')
      .select('id, name, phone, whatsapp, city, is_active, created_at, subscriptions(status, current_period_end, trial_ends_at, plan_id)')
      .order('created_at', { ascending: false })

    setRestaurants((data as RestaurantRow[] | null) ?? [])
    setLoading(false)
  }

  function authenticate() {
    if (secret === 'admin1234') {
      setAuthenticated(true)
      loadData()
    } else {
      alert('Mot de passe incorrect')
    }
  }

  async function activate(restoId: string, restoName: string) {
    const plan = selectedPlan[restoId] ?? 'pro'
    setActivating(restoId)
    const res = await fetch('/api/admin/activate-subscription', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, restaurant_id: restoId, plan }),
    })
    const data = await res.json()
    if (data.success) {
      alert(`✅ ${restoName} activé jusqu'au ${new Date(data.expires_at).toLocaleDateString('fr-MA')}`)
      loadData()
    } else {
      alert(`Erreur: ${data.error}`)
    }
    setActivating(null)
  }

  function sendWhatsApp(phone: string, name: string, plan: string, expiryStr: string | null) {
    const price = PLAN_PRICES[plan] ?? 599
    const expiry = expiryStr ? new Date(expiryStr).toLocaleDateString('fr-MA') : '30 jours'
    const msg = WHATSAPP_TEMPLATE(name, plan, price, expiry)
    const clean = phone.replace(/[^0-9]/g, '')
    const intl = clean.startsWith('0') ? '212' + clean.slice(1) : clean
    window.open(`https://wa.me/${intl}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  const filtered = restaurants.filter(r => {
    const sub = r.subscriptions?.[0]
    const status = sub?.status ?? 'none'
    const expired = sub?.current_period_end && new Date(sub.current_period_end) < new Date()
    if (filter === 'all') return true
    if (filter === 'trial') return status === 'trial'
    if (filter === 'active') return status === 'active' && !expired
    if (filter === 'expired') return status === 'past_due' || (status === 'active' && expired) || status === 'none'
    return true
  })

  const stats = {
    total: restaurants.length,
    active: restaurants.filter(r => r.subscriptions?.[0]?.status === 'active').length,
    trial: restaurants.filter(r => r.subscriptions?.[0]?.status === 'trial').length,
    expired: restaurants.filter(r => !r.subscriptions?.[0] || r.subscriptions[0].status === 'past_due').length,
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-sm">
          <h1 className="font-bold text-white text-lg mb-4">Admin — Abonnements</h1>
          <input
            type="password"
            value={secret}
            onChange={e => setSecret(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && authenticate()}
            placeholder="Mot de passe admin"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary-500 mb-3"
          />
          <button onClick={authenticate} className="w-full bg-primary-500 hover:bg-primary-400 text-white py-3 rounded-xl font-medium transition">
            Accéder
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Gestion Abonnements</h1>
            <p className="text-zinc-400 text-sm">Activez manuellement après réception du paiement</p>
          </div>
          <button onClick={loadData} className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition text-zinc-400">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total', value: stats.total, color: 'text-white' },
            { label: 'Actifs', value: stats.active, color: 'text-green-400' },
            { label: 'Essai', value: stats.trial, color: 'text-yellow-400' },
            { label: 'Expirés', value: stats.expired, color: 'text-red-400' },
          ].map(s => (
            <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 text-center">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-zinc-500 text-xs mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Revenus mensuels estimés */}
        <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-zinc-400 text-sm">Revenus mensuels estimés</p>
            <p className="text-2xl font-bold text-green-400">{stats.active * 599} MAD</p>
          </div>
          <div className="text-right text-sm text-zinc-500">
            <p>{stats.active} restaurant{stats.active > 1 ? 's' : ''} actif{stats.active > 1 ? 's' : ''}</p>
            <p>× 599 MAD/mois (Pro)</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          {(['all', 'trial', 'active', 'expired'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filter === f ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {f === 'all' ? 'Tous' : f === 'trial' ? 'Essai' : f === 'active' ? 'Actifs' : 'Expirés/Sans'}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-zinc-500 p-10">Aucun restaurant</p>
          ) : (
            <div className="divide-y divide-zinc-800/50">
              {filtered.map(r => {
                const sub = r.subscriptions?.[0]
                const status = sub?.status ?? 'none'
                const expired = sub?.current_period_end && new Date(sub.current_period_end) < new Date()
                const statusKey = expired ? 'past_due' : status
                const statusCfg = STATUS_LABEL[statusKey] ?? STATUS_LABEL.none
                const expiryDate = sub?.current_period_end ?? sub?.trial_ends_at
                const plan = selectedPlan[r.id] ?? 'pro'
                const contactPhone = r.whatsapp ?? r.phone

                return (
                  <div key={r.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-white">{r.name}</p>
                        <span className={`text-xs font-medium ${statusCfg.color}`}>{statusCfg.label}</span>
                      </div>
                      <div className="flex flex-wrap gap-3 mt-1 text-xs text-zinc-500">
                        <span>📍 {r.city}</span>
                        {contactPhone && <span>📱 {contactPhone}</span>}
                        {expiryDate && (
                          <span className={expired ? 'text-red-400' : 'text-zinc-500'}>
                            {expired ? '⚠ Expiré le ' : '↻ Expire le '}
                            {new Date(expiryDate).toLocaleDateString('fr-MA')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* Contact WhatsApp */}
                      {contactPhone && (
                        <button
                          onClick={() => sendWhatsApp(contactPhone, r.name, plan, sub?.current_period_end ?? null)}
                          className="p-2 rounded-xl bg-green-500/10 hover:bg-green-500/20 text-green-400 transition"
                          title="Envoyer WhatsApp"
                        >
                          <MessageCircle size={15} />
                        </button>
                      )}
                      {contactPhone && (
                        <a
                          href={`tel:${contactPhone}`}
                          className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 transition"
                          title="Appeler"
                        >
                          <Phone size={15} />
                        </a>
                      )}

                      {/* Plan selector */}
                      <div className="relative">
                        <select
                          value={plan}
                          onChange={e => setSelectedPlan(prev => ({ ...prev, [r.id]: e.target.value }))}
                          className="appearance-none bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs rounded-lg px-3 py-2 pr-7 focus:outline-none"
                        >
                          <option value="starter">Starter — 299 MAD</option>
                          <option value="pro">Pro — 599 MAD</option>
                          <option value="enterprise">Enterprise — 999 MAD</option>
                        </select>
                        <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
                      </div>

                      {/* Activate button */}
                      <button
                        onClick={() => activate(r.id, r.name)}
                        disabled={activating === r.id}
                        className="bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-medium transition flex items-center gap-1.5"
                      >
                        {activating === r.id
                          ? <Loader2 size={12} className="animate-spin" />
                          : status === 'active' && !expired
                            ? <RefreshCw size={12} />
                            : <CheckCircle size={12} />
                        }
                        {status === 'active' && !expired ? 'Renouveler' : 'Activer'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Instructions de paiement */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-semibold text-white text-sm">Instructions de paiement à envoyer aux restaurants</h3>
          <div className="bg-zinc-950 rounded-xl p-4 text-sm text-zinc-300 space-y-1.5">
            <p>💳 <strong>Virement bancaire :</strong></p>
            <div className="pl-4 space-y-0.5 text-zinc-400">
              <p>Nom : <span className="text-white">ADDI ZINEB</span></p>
              <p>RIB : <span className="text-white">011 780 0000582000005657 57</span></p>
              <p>IBAN : <span className="text-white">MA64 0117 8000 0058 2000 0056 5757</span></p>
              <p>BIC : <span className="text-white">BMCEMAMC</span></p>
            </div>
            <p className="pt-1">📱 <strong>WhatsApp / appel :</strong> <span className="text-white">+212 675 833 017</span></p>
            <p>📝 <strong>Référence :</strong> [Nom du restaurant] + Tablein</p>
            <p>✅ Activation sous 24h après réception du virement</p>
          </div>
        </div>

      </div>
    </div>
  )
}
