'use client'

import { useState } from 'react'
import { Zap, Globe, ChefHat, CheckCircle, Loader2, Play, ArrowRight, Instagram, Video } from 'lucide-react'

type LogEntry = { time: string; msg: string; type: 'info' | 'success' | 'error' | 'warn' }

function makeSlug(name: string): string {
  return name.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    + '-' + Math.random().toString(36).slice(2, 5)
}

function mapGoogleCategories(cats: string[]): string[] {
  const MAP: Record<string, string> = {
    'moroccan': 'Marocain', 'moroccan restaurant': 'Marocain', 'marocain': 'Marocain',
    'burger': 'Burger', 'burger restaurant': 'Burger',
    'pizza': 'Pizza', 'pizza restaurant': 'Pizza', 'pizzeria': 'Pizza',
    'sushi': 'Sushi', 'japanese': 'Sushi', 'japanese restaurant': 'Sushi',
    'chinese': 'Asiatique', 'asian': 'Asiatique', 'asian restaurant': 'Asiatique',
    'french': 'Français', 'french restaurant': 'Français',
    'lebanese': 'Libanais', 'lebanese restaurant': 'Libanais',
    'seafood': 'Fruits de mer', 'seafood restaurant': 'Fruits de mer',
    'vegetarian': 'Végétarien',
    'fast food': 'Fast Food', 'fast food restaurant': 'Fast Food',
    'café': 'Café', 'coffee shop': 'Café', 'cafe': 'Café',
  }
  const result: string[] = []
  for (const c of cats) {
    const m = MAP[c.toLowerCase()]
    if (m && !result.includes(m)) result.push(m)
  }
  return result.length ? result : ['Restaurant']
}

const QUERIES = [
  'restaurants Casablanca Maarif',
  'restaurants Casablanca Anfa',
  'restaurants Casablanca Centre',
  'restaurants Casablanca Ain Diab',
  'restaurants Casablanca Bourgogne',
  'restaurant marocain Casablanca',
  'fast food Casablanca',
  'pizzeria Casablanca',
  'café restaurant Casablanca',
]

export default function PipelinePage() {
  const [secret, setSecret] = useState('')
  const [selectedQueries, setSelectedQueries] = useState(QUERIES.slice(0, 4))
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0) // 0=idle, 1=apify, 2=firecrawl, 3=done
  const [stats, setStats] = useState({ restaurants: 0, withWebsite: 0, menuItems: 0, socialPhotos: 0 })

  function log(msg: string, type: LogEntry['type'] = 'info') {
    const time = new Date().toLocaleTimeString('fr-MA')
    setLogs(prev => [...prev, { time, msg, type }])
  }

  async function saveBatch(restaurants: object[]): Promise<number> {
    let total = 0
    for (let i = 0; i < restaurants.length; i += 50) {
      const chunk = restaurants.slice(i, i + 50)
      const res = await fetch('/api/admin/osm-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, restaurants: chunk }),
      })
      if (res.ok) { const d = await res.json(); total += d.imported ?? 0 }
    }
    return total
  }

  // ─── PHASE 1: Apify ───────────────────────────────────────────────────────
  async function runApify(): Promise<{ restaurantCount: number; withWebsite: number }> {
    log('🚀 Phase 1 — Google Maps (Apify)...', 'info')

    const startRes = await fetch('/api/admin/apify-run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, action: 'start', queries: selectedQueries }),
    })
    const startData = await startRes.json()
    if (!startData.runId) { log(`❌ Apify: ${startData.error}`, 'error'); return { restaurantCount: 0, withWebsite: 0 } }

    const { runId, datasetId } = startData
    log(`✅ Run démarré (ID: ${runId.slice(0, 8)}...)`, 'success')
    log('⏳ Scraping Google Maps en cours...', 'info')

    // Poll status
    let status = 'RUNNING'
    let did = datasetId
    let itemCount = 0
    let attempts = 0

    while (status === 'RUNNING' || status === 'READY') {
      await new Promise(r => setTimeout(r, 6000))
      attempts++
      const statusRes = await fetch('/api/admin/apify-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, action: 'status', runId, datasetId: did }),
      })
      const sd = await statusRes.json()
      status = sd.status
      did = sd.datasetId || did
      itemCount = sd.itemCount || itemCount  // keep last count if 0
      if (attempts % 3 === 0) log(`🔄 ${itemCount} restaurants trouvés... (${status})`, 'info')
      if (attempts > 120) { log('⏱ Timeout Apify', 'warn'); break }
    }

    if (status !== 'SUCCEEDED') { log(`❌ Run ${status}`, 'error'); return { restaurantCount: 0, withWebsite: 0 } }
    log(`🎉 ${itemCount} restaurants trouvés !`, 'success')

    // Fetch + save
    let totalImported = 0
    let totalWithWebsite = 0
    let offset = 0

    while (true) {
      const fetchRes = await fetch('/api/admin/apify-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, action: 'fetch', datasetId: did, offset, limit: 100 }),
      })
      const fd = await fetchRes.json()
      const batch = fd.restaurants ?? []
      if (batch.length === 0) break

      // Count restaurants with websites (stored in google_maps_url for now)
      // Note: Apify returns website in the raw data, we need to save it
      totalWithWebsite += batch.filter((r: { website?: string }) => r.website).length

      const saved = await saveBatch(batch)
      totalImported += saved
      log(`💾 Lot sauvegardé: ${saved} restaurants`, 'success')

      offset += 100
      if (batch.length < 100) break
    }

    log(`✅ Phase 1 terminée: ${totalImported} restaurants importés`, 'success')
    return { restaurantCount: totalImported, withWebsite: totalWithWebsite }
  }

  // ─── PHASE 2: Firecrawl + Gemini menu enrichment ─────────────────────────
  async function runMenuEnrichment(): Promise<number> {
    log('🌐 Phase 2 — Enrichissement menus (Firecrawl + AI)...', 'info')

    // Get restaurants from DB that were just imported
    const listRes = await fetch('/api/admin/enrich-menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, action: 'list', limit: 200 }),
    })
    const listData = await listRes.json()
    const restaurants = listData.restaurants ?? []
    log(`📋 ${restaurants.length} restaurants à enrichir`, 'info')

    let totalMenuItems = 0
    let processed = 0

    for (const resto of restaurants) {
      // Search for website
      const searchRes = await fetch('/api/admin/enrich-menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, action: 'search-website', restaurantName: resto.name, city: 'Casablanca' }),
      })
      const searchData = await searchRes.json()
      const website = searchData.website

      if (!website) { processed++; continue }

      // Scrape + extract menu
      const scrapeRes = await fetch('/api/admin/enrich-menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, action: 'scrape', restaurantId: resto.id, websiteUrl: website }),
      })
      const scrapeData = await scrapeRes.json()

      if (scrapeData.menuItems > 0) {
        totalMenuItems += scrapeData.menuItems
        log(`✅ ${resto.name}: ${scrapeData.menuItems} plats extraits`, 'success')
      }

      processed++
      if (processed % 10 === 0) log(`🔄 ${processed}/${restaurants.length} traités...`, 'info')

      await new Promise(r => setTimeout(r, 500)) // Rate limiting
    }

    log(`✅ Phase 2 terminée: ${totalMenuItems} plats importés`, 'success')
    return totalMenuItems
  }

  // ─── MAIN ─────────────────────────────────────────────────────────────────
  async function runFullPipeline() {
    if (!secret) { log('❌ Mot de passe requis', 'error'); return }
    setLogs([])
    setStats({ restaurants: 0, withWebsite: 0, menuItems: 0, socialPhotos: 0 })

    // Phase 1
    setPhase(1)
    const { restaurantCount, withWebsite } = await runApify()
    setStats(s => ({ ...s, restaurants: restaurantCount, withWebsite, socialPhotos: 0 }))

    if (restaurantCount === 0) { setPhase(0); return }

    // Phase 2 — Photos pour les restaurants sans image
    setPhase(2)
    log('📸 Phase 2 — Enrichissement photos...', 'info')
    try {
      const photoRes = await fetch('/api/admin/enrich-photos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, limit: 30 }),
      })
      const photoData = await photoRes.json()
      const photosUpdated = photoData.updated ?? 0
      setStats(s => ({ ...s, socialPhotos: photosUpdated }))
      log(`✅ ${photosUpdated} restaurants enrichis avec des photos Google Maps`, 'success')
    } catch (e) {
      log(`⚠️ Photos: ${String(e)}`, 'warn')
    }

    // Phase 3 — Menus (si Firecrawl disponible)
    setPhase(2)
    const menuItems = await runMenuEnrichment()
    setStats(s => ({ ...s, menuItems }))

    setPhase(3)
    log('🏁 Pipeline complet terminé !', 'success')
  }

  const logColors = { info: 'text-zinc-300', success: 'text-green-400', error: 'text-red-400', warn: 'text-yellow-400' }

  return (
    <div className="min-h-screen bg-zinc-950 p-4">
      <div className="max-w-2xl mx-auto space-y-4">

        <div>
          <h1 className="text-2xl font-bold text-white">Pipeline Import Complet</h1>
          <p className="text-zinc-500 text-sm mt-1">Apify Google Maps → Firecrawl Menus → Supabase</p>
        </div>

        {/* Pipeline steps */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { icon: Zap, label: 'Google Maps', sub: 'Photos + infos Google', phase: 1 },
            { icon: Instagram, label: 'Instagram', sub: 'Photos des plats', phase: 2 },
            { icon: ChefHat, label: 'Menus + AI', sub: 'Firecrawl + Gemini', phase: 2 },
          ].map((step, i) => (
            <div key={i} className={`bg-zinc-900 border rounded-xl p-3 text-center transition ${
              phase === step.phase ? 'border-primary-500 bg-primary-500/5' :
              phase > step.phase ? 'border-green-500/30' : 'border-zinc-800'
            }`}>
              <step.icon size={20} className={`mx-auto mb-1 ${
                phase === step.phase ? 'text-primary-400 animate-pulse' :
                phase > step.phase ? 'text-green-400' : 'text-zinc-600'
              }`} />
              <p className="text-xs font-semibold text-white">{step.label}</p>
              <p className="text-[10px] text-zinc-500">{step.sub}</p>
            </div>
          ))}
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Mot de passe admin</label>
            <input type="password" value={secret} onChange={e => setSecret(e.target.value)}
              placeholder="admin1234"
              className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary-500" />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-2">
              Zones à scraper ({selectedQueries.length})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUERIES.map(q => (
                <button key={q}
                  onClick={() => setSelectedQueries(prev =>
                    prev.includes(q) ? prev.filter(x => x !== q) : [...prev, q]
                  )}
                  className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                    selectedQueries.includes(q)
                      ? 'bg-primary-500/20 border-primary-500/40 text-primary-300'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-500 hover:text-white'
                  }`}>
                  {q.replace('restaurants Casablanca ', '').replace('restaurant ', '').replace(' Casablanca', '') || q}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={runFullPipeline}
            disabled={phase === 1 || phase === 2}
            className="w-full bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white font-bold rounded-xl py-3.5 flex items-center justify-center gap-2 transition text-sm"
          >
            {phase === 0 || phase === 3 ? (
              <><Play size={16} /> Lancer le pipeline complet</>
            ) : (
              <><Loader2 size={16} className="animate-spin" />
                {phase === 1 ? 'Phase 1 — Apify en cours...' : 'Phase 2 — Menus en cours...'}
              </>
            )}
          </button>
        </div>

        {/* Stats */}
        {(stats.restaurants > 0 || stats.menuItems > 0) && (
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Restaurants', value: stats.restaurants, color: 'text-primary-400' },
              { label: 'Plats importés', value: stats.menuItems, color: 'text-green-400' },
              { label: 'Photos social', value: stats.socialPhotos, color: 'text-pink-400' },
            ].map((s, i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-center">
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-[10px] text-zinc-500">{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Logs */}
        {logs.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-xs font-semibold text-zinc-400 mb-3 uppercase tracking-wide">Logs</p>
            <div className="space-y-0.5 max-h-72 overflow-y-auto font-mono text-xs">
              {logs.map((l, i) => (
                <p key={i} className={logColors[l.type]}>
                  <span className="text-zinc-600">{l.time}</span> {l.msg}
                </p>
              ))}
            </div>
          </div>
        )}

        {phase === 3 && (
          <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-5 text-center">
            <CheckCircle size={32} className="text-green-400 mx-auto mb-2" />
            <p className="text-white font-bold text-lg">Import terminé !</p>
            <p className="text-zinc-400 text-sm mb-4">
              {stats.restaurants} restaurants • {stats.menuItems} plats
            </p>
            <a href="/fr/restaurants" target="_blank"
              className="inline-flex items-center gap-2 bg-primary-500 text-white px-6 py-2.5 rounded-xl font-semibold text-sm hover:bg-primary-400 transition">
              Voir l'application <ArrowRight size={15} />
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
