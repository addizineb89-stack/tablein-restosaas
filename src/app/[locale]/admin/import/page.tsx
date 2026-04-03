'use client'

import { useState } from 'react'
import { Play, CheckCircle, Loader2, MapPin, Zap, RefreshCw, Download } from 'lucide-react'

// ─── OSM helpers ────────────────────────────────────────────────────────────
const CASA_BBOX = '33.40,-7.80,33.70,-7.40'

const AMENITY_TYPES = [
  { value: 'restaurant', label: 'Restaurants' },
  { value: 'fast_food', label: 'Fast Food' },
  { value: 'cafe', label: 'Cafés' },
]

const CUISINE_MAP: Record<string, string> = {
  moroccan: 'Marocain', marocain: 'Marocain', burger: 'Burger', pizza: 'Pizza',
  sushi: 'Sushi', japanese: 'Sushi', lebanese: 'Libanais', french: 'Français',
  sandwich: 'Fast Food', fast_food: 'Fast Food', seafood: 'Fruits de mer',
  vegetarian: 'Végétarien',
}

function mapCuisine(cuisine: string): string[] {
  if (!cuisine) return ['Marocain']
  const tags: string[] = []
  for (const [key, val] of Object.entries(CUISINE_MAP)) {
    if (cuisine.toLowerCase().includes(key) && !tags.includes(val)) tags.push(val)
  }
  return tags.length ? tags : ['Marocain']
}

function makeSlug(name: string): string {
  return name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    + '-' + Math.random().toString(36).slice(2, 5)
}

// Requêtes Apify pour couvrir Casablanca
const APIFY_QUERIES = [
  'restaurants Casablanca Maarif',
  'restaurants Casablanca Anfa',
  'restaurants Casablanca Centre ville',
  'restaurants Casablanca Ain Diab',
  'restaurants Casablanca Bourgogne',
  'restaurants Casablanca Gauthier',
  'fast food Casablanca',
  'café restaurant Casablanca',
  'restaurant marocain Casablanca',
  'pizzeria Casablanca',
]

async function saveBatch(secret: string, restaurants: object[]): Promise<number> {
  let total = 0
  for (let i = 0; i < restaurants.length; i += 50) {
    const chunk = restaurants.slice(i, i + 50)
    try {
      const res = await fetch('/api/admin/osm-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, restaurants: chunk }),
      })
      if (res.ok) {
        const d = await res.json()
        total += d.imported ?? 0
      } else {
        console.error('Save error:', await res.text())
      }
    } catch (e) {
      console.error(e)
    }
  }
  return total
}

export default function BulkImportPage() {
  const [secret, setSecret] = useState('')
  const [tab, setTab] = useState<'apify' | 'osm'>('apify')
  const [selectedTypes, setSelectedTypes] = useState(['restaurant', 'fast_food', 'cafe'])
  const [selectedQueries, setSelectedQueries] = useState(APIFY_QUERIES.slice(0, 5))
  const [loading, setLoading] = useState(false)
  const [log, setLog] = useState<string[]>([])
  const [stats, setStats] = useState<{ imported: number; total: number } | null>(null)

  // Apify state
  const [runId, setRunId] = useState('')
  const [datasetId, setDatasetId] = useState('')
  const [runStatus, setRunStatus] = useState('')

  function addLog(msg: string) {
    setLog(prev => [...prev, `${new Date().toLocaleTimeString('fr-MA')} — ${msg}`])
  }

  // ─── APIFY IMPORT ──────────────────────────────────────────────────────────
  async function startApifyImport() {
    if (!secret) { addLog('❌ Mot de passe admin requis'); return }
    setLoading(true)
    setLog([])
    setStats(null)
    setRunId('')
    setDatasetId('')
    setRunStatus('')

    addLog(`🚀 Démarrage Apify Google Maps Scraper...`)
    addLog(`📍 Requêtes: ${selectedQueries.length} zones de Casablanca`)

    try {
      const res = await fetch('/api/admin/apify-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, action: 'start', queries: selectedQueries }),
      })
      const data = await res.json()
      if (!res.ok || !data.runId) {
        addLog(`❌ Erreur démarrage: ${data.error || 'Inconnue'}`)
        setLoading(false)
        return
      }

      const rid = data.runId
      const did = data.datasetId
      setRunId(rid)
      setDatasetId(did)
      addLog(`✅ Run démarré: ${rid}`)
      addLog(`⏳ Scraping en cours (peut prendre 3-10 min)...`)

      // Polling statut
      await pollApifyRun(rid, did)

    } catch (err) {
      addLog(`❌ Erreur: ${String(err)}`)
      setLoading(false)
    }
  }

  async function pollApifyRun(rid: string, did: string) {
    let attempts = 0
    const maxAttempts = 120 // 10 min max (5s interval)

    while (attempts < maxAttempts) {
      await new Promise(r => setTimeout(r, 5000))
      attempts++

      try {
        const res = await fetch('/api/admin/apify-run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ secret, action: 'status', runId: rid }),
        })
        const data = await res.json()
        const status = data.status
        const count = data.itemCount ?? 0

        setRunStatus(status)

        if (status === 'RUNNING' || status === 'READY') {
          if (attempts % 6 === 0) addLog(`🔄 En cours... ${count} restaurants trouvés`)
          continue
        }

        if (status === 'SUCCEEDED') {
          addLog(`🎉 Scraping terminé ! ${count} restaurants trouvés`)
          await fetchAndSaveApify(did || data.datasetId, count)
          return
        }

        if (status === 'FAILED' || status === 'ABORTED') {
          addLog(`❌ Run ${status}: ${JSON.stringify(data)}`)
          setLoading(false)
          return
        }

      } catch (e) {
        addLog(`⚠️ Erreur polling: ${String(e)}`)
      }
    }

    addLog('⏱ Timeout — vérifiez votre dashboard Apify')
    setLoading(false)
  }

  async function fetchAndSaveApify(did: string, totalItems: number) {
    addLog(`📥 Téléchargement des données...`)
    let totalImported = 0
    let offset = 0
    const FETCH_LIMIT = 100

    while (offset < totalItems + FETCH_LIMIT) {
      try {
        const res = await fetch('/api/admin/apify-run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ secret, action: 'fetch', datasetId: did, offset, limit: FETCH_LIMIT }),
        })
        const data = await res.json()
        const batch = data.restaurants ?? []

        if (batch.length === 0) break

        addLog(`💾 Lot ${offset / FETCH_LIMIT + 1}: ${batch.length} restaurants...`)
        const saved = await saveBatch(secret, batch)
        totalImported += saved
        addLog(`✅ ${saved} sauvegardés`)

        offset += FETCH_LIMIT
        if (batch.length < FETCH_LIMIT) break

      } catch (e) {
        addLog(`❌ Erreur fetch: ${String(e)}`)
        break
      }
    }

    setStats({ imported: totalImported, total: totalItems })
    addLog(`🏁 Import terminé: ${totalImported} restaurants avec photos Google !`)
    setLoading(false)
  }

  // ─── OSM IMPORT ────────────────────────────────────────────────────────────
  async function fetchOverpass(query: string) {
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
      const text = await res.text()
      if (!text.trim().startsWith('<')) return JSON.parse(text)
    } catch { /* continue */ }

    addLog('⚠️ Serveur principal occupé, essai alternatif...')
    await new Promise(r => setTimeout(r, 2000))
    try {
      const res2 = await fetch('https://overpass.kumi.systems/api/interpreter', {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
      const text2 = await res2.text()
      if (!text2.trim().startsWith('<')) return JSON.parse(text2)
    } catch { /* continue */ }
    return null
  }

  type OsmElement = { type: string; lat?: number; lon?: number; tags?: Record<string, string> }
  type Restaurant = {
    name: string; slug: string; description: null; phone: string | null
    address: string | null; city: string; cuisine_tags: string[]
    avg_price_mad: null; rating: null; reviews_count: number
    image_url: null; latitude: number | null; longitude: number | null; is_active: boolean
  }

  async function runOsmImport() {
    if (!secret) { addLog('❌ Mot de passe admin requis'); return }
    setLoading(true)
    setLog([])
    setStats(null)
    let totalImported = 0, totalFetched = 0

    for (const amenity of selectedTypes) {
      const label = AMENITY_TYPES.find(t => t.value === amenity)?.label ?? amenity
      addLog(`🔍 Recherche ${label} à Casablanca...`)
      try {
        const q = `[out:json][timeout:60];(node["amenity"="${amenity}"](${CASA_BBOX});way["amenity"="${amenity}"](${CASA_BBOX}););out body;>;out skel qt;`
        const data = await fetchOverpass(q)
        if (!data) { addLog(`❌ ${label}: serveurs indisponibles`); continue }

        const elements: OsmElement[] = data.elements ?? []
        addLog(`📦 ${elements.length} ${label} trouvés`)
        totalFetched += elements.length

        const restaurants: Restaurant[] = (elements
          .filter(e => e.type === 'node' && e.tags?.name)
          .map(el => {
            const tags = el.tags ?? {}
            const name = (tags.name || tags['name:fr'] || '').trim()
            if (!name || name.length < 2) return null
            return {
              name, slug: makeSlug(name), description: null,
              phone: tags.phone ?? tags['contact:phone'] ?? null,
              address: [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ') || null,
              city: 'Casablanca',
              cuisine_tags: mapCuisine(tags.cuisine ?? (amenity === 'fast_food' ? 'fast_food' : '')),
              avg_price_mad: null, rating: null, reviews_count: 0, image_url: null,
              latitude: el.lat ?? null, longitude: el.lon ?? null, is_active: true,
            }
          })
          .filter(Boolean) as Restaurant[])

        if (restaurants.length === 0) { addLog(`⚠️ Aucun ${label} valide`); continue }
        addLog(`💾 Sauvegarde ${restaurants.length} ${label}...`)
        const imported = await saveBatch(secret, restaurants)
        totalImported += imported
        addLog(`✅ ${imported} importés`)
      } catch (err) {
        addLog(`❌ Erreur ${label}: ${String(err)}`)
      }
      await new Promise(r => setTimeout(r, 1500))
    }

    setStats({ imported: totalImported, total: totalFetched })
    addLog(`🎉 Terminé ! ${totalImported} restaurants importés`)
    setLoading(false)
  }

  function toggleQuery(q: string) {
    setSelectedQueries(prev => prev.includes(q) ? prev.filter(x => x !== q) : [...prev, q])
  }

  return (
    <div className="min-h-screen bg-zinc-950 p-4">
      <div className="max-w-2xl mx-auto space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <MapPin className="text-primary-400" size={22} />
            Import restaurants — Casablanca
          </h1>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-zinc-900 rounded-2xl p-1">
          <button
            onClick={() => setTab('apify')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition ${
              tab === 'apify' ? 'bg-primary-500 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Zap size={15} /> Google Maps (Apify)
          </button>
          <button
            onClick={() => setTab('osm')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition ${
              tab === 'osm' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <MapPin size={15} /> OpenStreetMap
          </button>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Mot de passe admin</label>
            <input type="password" value={secret} onChange={e => setSecret(e.target.value)}
              placeholder="admin1234"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary-500" />
          </div>

          {tab === 'apify' && (
            <>
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2.5 text-amber-400 text-xs space-y-1">
                <p className="font-semibold">✨ Mode Google Maps</p>
                <p>Récupère les vraies photos, notes, téléphones depuis Google Maps.</p>
                <p>Nécessite une clé Apify configurée dans les variables d'environnement.</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">
                  Zones à scraper ({selectedQueries.length} sélectionnées)
                </label>
                <div className="flex flex-wrap gap-2">
                  {APIFY_QUERIES.map(q => (
                    <button key={q} onClick={() => toggleQuery(q)}
                      className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                        selectedQueries.includes(q)
                          ? 'bg-primary-500/20 border-primary-500/50 text-primary-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-500 hover:text-white'
                      }`}>
                      {q.replace('restaurants Casablanca ', '').replace('restaurant ', '').replace('Casablanca', '').trim() || q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-zinc-800 rounded-xl p-3 text-xs text-zinc-400 space-y-1">
                <p>🕐 Durée estimée : 5-15 minutes</p>
                <p>📸 Inclut les vraies photos Google Maps</p>
                <p>⭐ Inclut les notes et nombre d'avis Google</p>
                <p>📍 Coordonnées GPS précises</p>
              </div>

              <button onClick={startApifyImport} disabled={loading || selectedQueries.length === 0}
                className="w-full bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white font-semibold rounded-xl py-3 flex items-center justify-center gap-2 transition">
                {loading
                  ? <><Loader2 size={16} className="animate-spin" /> Scraping Google Maps...</>
                  : <><Zap size={16} /> Importer depuis Google Maps</>
                }
              </button>

              {runId && (
                <div className="text-xs text-zinc-500 space-y-1">
                  <p>Run ID: <span className="text-zinc-300 font-mono">{runId}</span></p>
                  {runStatus && <p>Statut: <span className={`font-semibold ${runStatus === 'SUCCEEDED' ? 'text-green-400' : runStatus === 'FAILED' ? 'text-red-400' : 'text-yellow-400'}`}>{runStatus}</span></p>}
                </div>
              )}
            </>
          )}

          {tab === 'osm' && (
            <>
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-3 py-2 text-green-400 text-xs">
                ✅ 100% gratuit — données de base (pas de photos)
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2">Types</label>
                <div className="flex gap-2">
                  {AMENITY_TYPES.map(t => (
                    <button key={t.value} onClick={() => setSelectedTypes(prev =>
                      prev.includes(t.value) ? prev.filter(x => x !== t.value) : [...prev, t.value]
                    )}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                        selectedTypes.includes(t.value)
                          ? 'bg-primary-500 border-primary-500 text-white'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-white'
                      }`}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={runOsmImport} disabled={loading || selectedTypes.length === 0}
                className="w-full bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 text-white font-semibold rounded-xl py-3 flex items-center justify-center gap-2 transition">
                {loading
                  ? <><Loader2 size={16} className="animate-spin" /> Import en cours...</>
                  : <><Download size={16} /> Importer depuis OpenStreetMap</>
                }
              </button>
            </>
          )}
        </div>

        {log.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-xs font-semibold text-zinc-400 mb-3 uppercase tracking-wide">Progression</p>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {log.map((l, i) => <p key={i} className="text-xs font-mono text-zinc-300">{l}</p>)}
            </div>
            {loading && (
              <div className="flex items-center gap-2 mt-3 text-xs text-zinc-500">
                <RefreshCw size={12} className="animate-spin" />
                Mise à jour automatique...
              </div>
            )}
          </div>
        )}

        {stats && (
          <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-green-400 font-semibold mb-3">
              <CheckCircle size={18} /> Import terminé !
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-zinc-900 rounded-xl p-3 text-center">
                <p className="text-3xl font-bold text-white">{stats.imported}</p>
                <p className="text-xs text-zinc-500">Importés</p>
              </div>
              <div className="bg-zinc-900 rounded-xl p-3 text-center">
                <p className="text-3xl font-bold text-zinc-400">{stats.total}</p>
                <p className="text-xs text-zinc-500">Trouvés</p>
              </div>
            </div>
            <a href="/fr/restaurants" target="_blank"
              className="block w-full bg-primary-500 hover:bg-primary-400 text-white text-sm font-semibold rounded-xl py-2.5 text-center transition">
              Voir les restaurants →
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
