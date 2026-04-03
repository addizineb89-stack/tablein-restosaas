'use client'

import { useState, useEffect } from 'react'
import { Sparkles, RefreshCw, CheckCircle, AlertCircle, Loader2, ChevronDown, ChevronUp, Play, Image, FileText, Phone, DollarSign, Star, Tag } from 'lucide-react'

type RestaurantRow = {
  id: string
  name: string
  city: string
  address: string | null
  description: string | null
  image_url: string | null
  phone: string | null
  avg_price_mad: number | null
  rating: number
  cuisine_tags: string[]
  completeness: number
  missing: string[]
}

type Stats = {
  total: number
  noPhoto: number
  noDescription: number
  noPhone: number
  noPrice: number
  noRating: number
  genericCuisine: number
}

type LogEntry = { time: string; msg: string; type: 'info' | 'success' | 'error' | 'warn' }

export default function EnrichPage() {
  const [secret, setSecret] = useState('admin1234')
  const [restaurants, setRestaurants] = useState<RestaurantRow[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(false)
  const [enriching, setEnriching] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [enrichedCount, setEnrichedCount] = useState(0)
  const [totalToEnrich, setTotalToEnrich] = useState(0)
  const [expandStats, setExpandStats] = useState(true)
  const [currentRestaurant, setCurrentRestaurant] = useState('')

  function log(msg: string, type: LogEntry['type'] = 'info') {
    setLogs(prev => [...prev, { time: new Date().toLocaleTimeString('fr-MA'), msg, type }])
  }

  async function loadRestaurants() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/enrich-restaurant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, action: 'list', limit: 200 }),
      })
      const data = await res.json()
      if (data.error) { log(`❌ ${data.error}`, 'error'); return }
      setRestaurants(data.restaurants ?? [])
      setStats(data.stats ?? null)
    } catch (e) {
      log(`❌ Erreur: ${String(e)}`, 'error')
    }
    setLoading(false)
  }

  async function enrichOne(r: RestaurantRow): Promise<boolean> {
    setCurrentRestaurant(r.name)
    try {
      const res = await fetch('/api/admin/enrich-restaurant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, action: 'enrich', restaurantId: r.id }),
      })
      const data = await res.json()
      if (data.error) {
        log(`⚠️ ${r.name}: ${data.error}`, 'warn')
        return false
      }
      if (data.updated > 0) {
        log(`✅ ${r.name}: ${data.sources.join(', ')}`, 'success')
      } else {
        log(`➖ ${r.name}: rien trouvé`, 'info')
      }
      return true
    } catch (e) {
      log(`❌ ${r.name}: ${String(e)}`, 'error')
      return false
    }
  }

  async function enrichAll() {
    if (!restaurants.length) return
    setEnriching(true)
    setLogs([])
    setEnrichedCount(0)

    // Only enrich restaurants with missing data
    const incomplete = restaurants.filter(r => r.completeness < 5)
    setTotalToEnrich(incomplete.length)
    log(`🚀 Enrichissement de ${incomplete.length} restaurants...`, 'info')

    for (let i = 0; i < incomplete.length; i++) {
      await enrichOne(incomplete[i])
      setEnrichedCount(i + 1)
      // Rate limit: Apify sync calls take ~30s each, add small delay
      if (i < incomplete.length - 1) await new Promise(r => setTimeout(r, 800))
    }

    log(`🏁 Terminé ! ${incomplete.length} restaurants traités.`, 'success')
    setCurrentRestaurant('')
    setEnriching(false)
    // Reload to show updated data
    await loadRestaurants()
  }

  async function enrichSingle(r: RestaurantRow) {
    setEnriching(true)
    await enrichOne(r)
    setEnriching(false)
    await loadRestaurants()
  }

  useEffect(() => { loadRestaurants() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const logColors = { info: 'text-zinc-300', success: 'text-green-400', error: 'text-red-400', warn: 'text-yellow-400' }

  const StatBadge = ({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: number; color: string }) => (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex items-center gap-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
        <Icon size={15} />
      </div>
      <div>
        <p className="text-lg font-bold text-white">{value}</p>
        <p className="text-[10px] text-zinc-500">{label}</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-zinc-950 p-4">
      <div className="max-w-3xl mx-auto space-y-4">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Sparkles size={22} className="text-primary-400" />
            Enrichissement des restaurants
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            Apify Google Maps + Gemini AI → description, photos, téléphone, prix, horaires
          </p>
        </div>

        {/* Config */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Mot de passe admin</label>
            <input type="password" value={secret} onChange={e => setSecret(e.target.value)}
              placeholder="admin1234"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary-500" />
          </div>
          <button
            onClick={loadRestaurants}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-300 text-sm rounded-xl py-2.5 transition"
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />}
            Actualiser la liste
          </button>
        </div>

        {/* Stats */}
        {stats && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <button
              onClick={() => setExpandStats(!expandStats)}
              className="w-full flex items-center justify-between text-sm font-semibold text-zinc-300 mb-3"
            >
              <span>Données manquantes ({stats.total} restaurants)</span>
              {expandStats ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            {expandStats && (
              <div className="grid grid-cols-3 gap-2">
                <StatBadge icon={Image} label="Sans photo" value={stats.noPhoto} color="bg-blue-500/10 text-blue-400" />
                <StatBadge icon={FileText} label="Sans desc." value={stats.noDescription} color="bg-purple-500/10 text-purple-400" />
                <StatBadge icon={Phone} label="Sans tel." value={stats.noPhone} color="bg-green-500/10 text-green-400" />
                <StatBadge icon={DollarSign} label="Sans prix" value={stats.noPrice} color="bg-yellow-500/10 text-yellow-400" />
                <StatBadge icon={Star} label="Sans note" value={stats.noRating} color="bg-orange-500/10 text-orange-400" />
                <StatBadge icon={Tag} label="Tag générique" value={stats.genericCuisine} color="bg-red-500/10 text-red-400" />
              </div>
            )}
          </div>
        )}

        {/* Enrich All Button */}
        {restaurants.length > 0 && (
          <button
            onClick={enrichAll}
            disabled={enriching}
            className="w-full bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white font-bold rounded-2xl py-4 flex items-center justify-center gap-2 transition"
          >
            {enriching ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>
                  {currentRestaurant
                    ? `Enrichissement: ${currentRestaurant} (${enrichedCount}/${totalToEnrich})`
                    : `Enrichissement en cours... (${enrichedCount}/${totalToEnrich})`
                  }
                </span>
              </>
            ) : (
              <>
                <Play size={18} />
                Enrichir tout — {restaurants.filter(r => r.completeness < 5).length} restaurants incomplets
              </>
            )}
          </button>
        )}

        {/* Progress bar */}
        {enriching && totalToEnrich > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
            <div className="flex justify-between text-xs text-zinc-400 mb-1.5">
              <span>Progression</span>
              <span>{Math.round((enrichedCount / totalToEnrich) * 100)}%</span>
            </div>
            <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-500 rounded-full transition-all duration-500"
                style={{ width: `${(enrichedCount / totalToEnrich) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Logs */}
        {logs.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-xs font-semibold text-zinc-400 mb-3 uppercase tracking-wide">Logs</p>
            <div className="space-y-0.5 max-h-60 overflow-y-auto font-mono text-xs">
              {logs.map((l, i) => (
                <p key={i} className={logColors[l.type]}>
                  <span className="text-zinc-600">{l.time}</span> {l.msg}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Restaurant list */}
        {restaurants.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">
              Restaurants ({restaurants.length}) — triés par complétude croissante
            </p>
            {restaurants.map(r => (
              <div key={r.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center gap-3">

                {/* Completeness badge */}
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                  r.completeness >= 5 ? 'bg-green-500/10 text-green-400' :
                  r.completeness >= 3 ? 'bg-yellow-500/10 text-yellow-400' :
                  'bg-red-500/10 text-red-400'
                }`}>
                  {r.completeness}/6
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white text-sm truncate">{r.name}</p>
                  <p className="text-xs text-zinc-500">{r.city}</p>
                  {r.missing.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {r.missing.map(m => (
                        <span key={m} className="text-[10px] bg-red-500/10 text-red-400 px-1.5 py-0.5 rounded-full">
                          {m}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {r.completeness >= 6 ? (
                    <CheckCircle size={16} className="text-green-400" />
                  ) : (
                    <AlertCircle size={16} className="text-yellow-400" />
                  )}
                  {r.completeness < 6 && (
                    <button
                      onClick={() => enrichSingle(r)}
                      disabled={enriching}
                      className="text-[10px] bg-primary-500/10 hover:bg-primary-500/20 border border-primary-500/30 text-primary-400 px-2 py-1 rounded-lg transition disabled:opacity-40"
                    >
                      Enrichir
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && restaurants.length === 0 && (
          <div className="text-center py-12 text-zinc-500">
            <Sparkles size={32} className="mx-auto mb-3 opacity-20" />
            <p>Cliquez sur Actualiser pour charger les restaurants</p>
          </div>
        )}

      </div>
    </div>
  )
}
