'use client'

import { useState } from 'react'
import { Loader2, Check, X, ChevronRight, Database, MapPin, Plus } from 'lucide-react'

const CASABLANCA_RESTAURANTS = [
  // Fast Food International
  { query: "McDonald's Casablanca", category: 'Fast Food' },
  { query: "KFC Casablanca", category: 'Fast Food' },
  { query: "Burger King Casablanca", category: 'Fast Food' },
  { query: "Pizza Hut Casablanca", category: 'Fast Food' },
  { query: "Quick Burger Casablanca", category: 'Fast Food' },
  { query: "Subway Casablanca", category: 'Fast Food' },
  { query: "Domino's Pizza Casablanca", category: 'Pizza' },
  // Fast Food Local
  { query: "Chicken Time Casablanca", category: 'Fast Food Local' },
  { query: "Tacos Time Casablanca", category: 'Fast Food Local' },
  { query: "Restaurant Rissani Casablanca", category: 'Marocain' },
  { query: "Snack Marhaba Casablanca", category: 'Marocain' },
  { query: "Cafétéria Salmia Casablanca", category: 'Marocain' },
  { query: "La Sqala Casablanca", category: 'Traditionnel' },
  { query: "Restaurant Al Mounia Casablanca", category: 'Traditionnel' },
  { query: "Rick's Cafe Casablanca", category: 'Fusion' },
  { query: "Le Cabestan Casablanca", category: 'Fruits de mer' },
  { query: "L'entrecôte Casablanca", category: 'Français' },
  { query: "Casa José Casablanca", category: 'Espagnol' },
  { query: "Noodlebox Casablanca", category: 'Asiatique' },
  { query: "Sushiko Casablanca", category: 'Japonais' },
  { query: "Black Burger Casablanca", category: 'Burger' },
  { query: "CFC Crispy Chicken Casablanca", category: 'Fast Food Local' },
  { query: "Hollywood Burger Casablanca", category: 'Burger' },
  { query: "Pizza Napoli Casablanca", category: 'Pizza' },
  { query: "Snack Dounia Casablanca", category: 'Marocain' },
  { query: "Restaurant Basmane Casablanca", category: 'Marocain' },
  { query: "Bab Marrakech Casablanca", category: 'Marocain' },
  { query: "Café Maure Casablanca", category: 'Café' },
  { query: "Patisserie Bennis Casablanca", category: 'Pâtisserie' },
  { query: "Aladdin Restaurant Casablanca", category: 'Libanais' },
]

type SeedResult = {
  query: string
  status: 'pending' | 'loading' | 'success' | 'skipped' | 'error'
  message?: string
  id?: string
  email?: string
  password?: string
}

export default function AdminSeedPage() {
  const [secret, setSecret] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [results, setResults] = useState<SeedResult[]>([])
  const [running, setRunning] = useState(false)
  const [customQuery, setCustomQuery] = useState('')
  const [selected, setSelected] = useState<Set<number>>(new Set(CASABLANCA_RESTAURANTS.map((_, i) => i)))

  function authenticate() {
    if (secret === 'admin1234' || secret === (process.env.NEXT_PUBLIC_ADMIN_SECRET ?? 'admin1234')) {
      setAuthenticated(true)
      setResults(CASABLANCA_RESTAURANTS.map(r => ({ query: r.query, status: 'pending' })))
    } else {
      alert('Mot de passe incorrect')
    }
  }

  async function seedOne(query: string, index: number): Promise<SeedResult> {
    setResults(prev => prev.map((r, i) => i === index ? { ...r, status: 'loading' } : r))

    const res = await fetch('/api/admin/scrape-and-seed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, query, city: 'Casablanca' }),
    })
    const data = await res.json()

    if (data.skipped) {
      return { query, status: 'skipped', message: data.message, id: data.id }
    }
    if (data.success) {
      return { query, status: 'success', id: data.id, email: data.email, password: data.password }
    }
    return { query, status: 'error', message: data.error ?? 'Erreur inconnue' }
  }

  async function seedSelected() {
    setRunning(true)
    const indices = Array.from(selected).sort((a, b) => a - b)

    for (const i of indices) {
      const query = CASABLANCA_RESTAURANTS[i].query
      const result = await seedOne(query, i)
      setResults(prev => prev.map((r, idx) => idx === i ? { ...result } : r))
      // Small delay to avoid rate limiting
      await new Promise(r => setTimeout(r, 2000))
    }
    setRunning(false)
  }

  async function addCustom() {
    if (!customQuery.trim()) return
    const newIndex = CASABLANCA_RESTAURANTS.length + results.filter(r => !CASABLANCA_RESTAURANTS.find(c => c.query === r.query)).length
    setResults(prev => [...prev, { query: customQuery, status: 'loading' }])
    const res = await fetch('/api/admin/scrape-and-seed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, query: customQuery }),
    })
    const data = await res.json()
    setResults(prev => prev.map((r, i) => i === newIndex ? {
      query: customQuery,
      status: data.success ? 'success' : data.skipped ? 'skipped' : 'error',
      message: data.message ?? data.error,
      id: data.id,
      email: data.email,
      password: data.password,
    } : r))
    setCustomQuery('')
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-primary-500/20 rounded-xl flex items-center justify-center">
              <Database size={20} className="text-primary-400" />
            </div>
            <div>
              <h1 className="font-bold text-white">Admin Seeder</h1>
              <p className="text-xs text-zinc-500">Tablein — Casablanca Seed Tool</p>
            </div>
          </div>
          <input
            type="password"
            value={secret}
            onChange={e => setSecret(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && authenticate()}
            placeholder="Mot de passe admin"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary-500 mb-3"
          />
          <button
            onClick={authenticate}
            className="w-full bg-primary-500 hover:bg-primary-400 text-white py-3 rounded-xl font-medium transition"
          >
            Accéder
          </button>
        </div>
      </div>
    )
  }

  const successCount = results.filter(r => r.status === 'success').length
  const errorCount = results.filter(r => r.status === 'error').length
  const skippedCount = results.filter(r => r.status === 'skipped').length
  const pendingCount = results.filter(r => r.status === 'pending').length

  return (
    <div className="min-h-screen bg-zinc-950 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Database size={24} className="text-primary-400" />
              Seeder — Restaurants Casablanca
            </h1>
            <p className="text-zinc-400 text-sm mt-1">
              Importation automatique via Google Maps · {CASABLANCA_RESTAURANTS.length} restaurants configurés
            </p>
          </div>
          <div className="flex gap-2 text-xs">
            <span className="bg-green-500/10 text-green-400 px-2 py-1 rounded-lg">{successCount} créés</span>
            <span className="bg-yellow-500/10 text-yellow-400 px-2 py-1 rounded-lg">{skippedCount} skippés</span>
            <span className="bg-red-500/10 text-red-400 px-2 py-1 rounded-lg">{errorCount} erreurs</span>
            <span className="bg-zinc-700/50 text-zinc-400 px-2 py-1 rounded-lg">{pendingCount} en attente</span>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-wrap gap-3 items-center">
          <button
            onClick={() => setSelected(new Set(CASABLANCA_RESTAURANTS.map((_, i) => i)))}
            className="text-xs text-primary-400 hover:text-primary-300 transition"
          >
            Tout sélectionner
          </button>
          <button
            onClick={() => setSelected(new Set())}
            className="text-xs text-zinc-500 hover:text-zinc-300 transition"
          >
            Désélectionner tout
          </button>
          <div className="flex-1" />
          <button
            onClick={seedSelected}
            disabled={running || selected.size === 0}
            className="bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl font-medium text-sm transition flex items-center gap-2"
          >
            {running ? <Loader2 size={14} className="animate-spin" /> : <ChevronRight size={14} />}
            {running ? 'Scraping en cours...' : `Lancer le seed (${selected.size} restaurants)`}
          </button>
        </div>

        {/* Custom restaurant */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex gap-3">
          <div className="relative flex-1">
            <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              value={customQuery}
              onChange={e => setCustomQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addCustom()}
              placeholder="Ajouter un restaurant manuellement (ex: Snack Tijini Casablanca)"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary-500 transition"
            />
          </div>
          <button
            onClick={addCustom}
            disabled={!customQuery.trim()}
            className="bg-zinc-700 hover:bg-zinc-600 disabled:opacity-40 text-white px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2"
          >
            <Plus size={14} />
            Ajouter
          </button>
        </div>

        {/* Results list */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="divide-y divide-zinc-800/50">
            {results.map((result, i) => {
              const cat = CASABLANCA_RESTAURANTS[i]?.category ?? 'Custom'
              return (
                <div
                  key={i}
                  className={`flex items-center gap-4 px-5 py-3.5 transition ${
                    i < CASABLANCA_RESTAURANTS.length ? 'cursor-pointer hover:bg-zinc-800/20' : ''
                  }`}
                  onClick={() => {
                    if (i >= CASABLANCA_RESTAURANTS.length) return
                    setSelected(prev => {
                      const n = new Set(prev)
                      n.has(i) ? n.delete(i) : n.add(i)
                      return n
                    })
                  }}
                >
                  {i < CASABLANCA_RESTAURANTS.length && (
                    <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition ${
                      selected.has(i) ? 'bg-primary-500 border-primary-500' : 'border-zinc-600'
                    }`}>
                      {selected.has(i) && <Check size={9} className="text-white" />}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium">{result.query}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">{cat}</span>
                      {result.message && (
                        <span className="text-xs text-zinc-500 truncate">{result.message}</span>
                      )}
                      {result.email && (
                        <span className="text-xs text-zinc-600">📧 {result.email}</span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0">
                    {result.status === 'pending' && (
                      <span className="text-xs text-zinc-600">En attente</span>
                    )}
                    {result.status === 'loading' && (
                      <Loader2 size={16} className="text-primary-400 animate-spin" />
                    )}
                    {result.status === 'success' && (
                      <div className="flex items-center gap-1 text-green-400">
                        <Check size={14} />
                        <span className="text-xs font-medium">Créé</span>
                      </div>
                    )}
                    {result.status === 'skipped' && (
                      <span className="text-xs text-yellow-400 font-medium">Déjà existant</span>
                    )}
                    {result.status === 'error' && (
                      <div className="flex items-center gap-1 text-red-400">
                        <X size={14} />
                        <span className="text-xs font-medium">Erreur</span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Credentials export */}
        {results.some(r => r.status === 'success') && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <h3 className="font-semibold text-white mb-3 text-sm">Identifiants générés (à sauvegarder !)</h3>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {results.filter(r => r.status === 'success' && r.email).map((r, i) => (
                <div key={i} className="flex items-center gap-3 bg-zinc-950 rounded-lg px-3 py-2 font-mono text-xs">
                  <span className="text-zinc-300 flex-1 truncate">{r.query}</span>
                  <span className="text-zinc-500">{r.email}</span>
                  <span className="text-zinc-600">{r.password}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
