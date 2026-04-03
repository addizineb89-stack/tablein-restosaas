'use client'

import { useState, useEffect } from 'react'
import { Sparkles, Search, Instagram, MapPin, Loader2, Check, Plus, X, ChevronDown, ChevronUp } from 'lucide-react'
import { createClient } from '@/lib/supabase'

type MenuSuggestion = { name: string; price: number | null; image_url: string | null }
type ImageItem = { url: string; caption: string | null; likes: number }

type ScrapeResult = {
  source: 'google' | 'instagram' | 'tiktok'
  profile?: string
  bio?: string
  name?: string
  description?: string
  phone?: string
  address?: string
  city?: string
  cuisine_tags?: string[]
  avg_price_mad?: number | null
  rating?: number | null
  images?: ImageItem[]
  items?: { thumbnail: string | null; description: string | null }[]
  menuSuggestions?: MenuSuggestion[]
}

export default function ImportPage() {
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Queries
  const [googleQuery, setGoogleQuery] = useState('')
  const [instaQuery, setInstaQuery] = useState('')
  const [tiktokQuery, setTiktokQuery] = useState('')

  // States
  const [scrapingGoogle, setScrapingGoogle] = useState(false)
  const [scrapingInsta, setScrapingInsta] = useState(false)
  const [scrapingTiktok, setScrapingTiktok] = useState(false)

  const [googleResult, setGoogleResult] = useState<ScrapeResult | null>(null)
  const [instaResult, setInstaResult] = useState<ScrapeResult | null>(null)
  const [tiktokResult, setTiktokResult] = useState<ScrapeResult | null>(null)

  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set())
  const [importing, setImporting] = useState(false)
  const [importedCount, setImportedCount] = useState(0)

  const [expandedSection, setExpandedSection] = useState<'google' | 'instagram' | 'tiktok' | null>('google')

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: resto } = await supabase.from('restaurants').select('id, name, city').eq('owner_id', user.id).single()
      if (resto) {
        const r = resto as { id: string; name: string; city: string }
        setRestaurantId(r.id)
        setGoogleQuery(`${r.name} ${r.city}`)
        setGoogleQuery(`${r.name} ${r.city}`)
      }
      setLoading(false)
    }
    load()
  }, [])

  async function scrapeGoogle() {
    if (!googleQuery.trim()) return
    setScrapingGoogle(true)
    setGoogleResult(null)
    const res = await fetch('/api/apify/scrape-restaurant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: googleQuery }),
    })
    const data = await res.json()
    if (res.ok) setGoogleResult({ source: 'google', ...data })
    setScrapingGoogle(false)
  }

  async function scrapeInstagram() {
    if (!instaQuery.trim()) return
    setScrapingInsta(true)
    setInstaResult(null)
    const res = await fetch('/api/apify/scrape-instagram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: instaQuery }),
    })
    const data = await res.json()
    if (res.ok) setInstaResult({ source: 'instagram', ...data })
    setScrapingInsta(false)
  }

  async function scrapeTiktok() {
    if (!tiktokQuery.trim()) return
    setScrapingTiktok(true)
    setTiktokResult(null)
    const res = await fetch('/api/apify/scrape-tiktok', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: tiktokQuery }),
    })
    const data = await res.json()
    if (res.ok) setTiktokResult({ source: 'tiktok', ...data })
    setScrapingTiktok(false)
  }

  async function applyGoogleInfo() {
    if (!restaurantId || !googleResult) return
    const supabase = createClient()
    await supabase.from('restaurants').update({
      ...(googleResult.name && { name: googleResult.name }),
      ...(googleResult.description && { description: googleResult.description }),
      ...(googleResult.phone && { phone: googleResult.phone }),
      ...(googleResult.address && { address: googleResult.address }),
      ...(googleResult.city && { city: googleResult.city }),
      ...(googleResult.cuisine_tags?.length && { cuisine_tags: googleResult.cuisine_tags }),
      ...(googleResult.avg_price_mad && { avg_price_mad: googleResult.avg_price_mad }),
      ...(googleResult.rating && { rating: googleResult.rating }),
    }).eq('id', restaurantId)
    alert('✅ Informations du restaurant mises à jour !')
  }

  // Collect all menu suggestions from all sources
  const allSuggestions: (MenuSuggestion & { source: string })[] = [
    ...(googleResult?.menuSuggestions ?? []).map(s => ({ ...s, source: 'Google Maps' })),
    ...(instaResult?.menuSuggestions ?? []).map(s => ({ ...s, source: 'Instagram' })),
    ...(tiktokResult?.menuSuggestions ?? []).map(s => ({ ...s, source: 'TikTok' })),
  ]

  function toggleItem(i: number) {
    setSelectedItems(prev => {
      const n = new Set(prev)
      n.has(i) ? n.delete(i) : n.add(i)
      return n
    })
  }

  function selectAll() {
    setSelectedItems(new Set(allSuggestions.map((_, i) => i)))
  }

  async function importSelected() {
    if (!restaurantId || selectedItems.size === 0) return
    setImporting(true)
    const supabase = createClient()
    const toInsert = Array.from(selectedItems).map(i => {
      const s = allSuggestions[i]
      return {
        restaurant_id: restaurantId,
        name: s.name,
        price: s.price ?? 0,
        image_url: s.image_url,
        category: 'Plats',
        is_available: true,
      }
    })
    await supabase.from('menu_items').insert(toInsert)
    setImportedCount(toInsert.length)
    setSelectedItems(new Set())
    setImporting(false)
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
          <Sparkles className="text-primary-400" size={28} />
          Import automatique
        </h1>
        <p className="text-zinc-400 text-sm">Importez les informations de votre restaurant depuis Google Maps, Instagram ou TikTok</p>
      </div>

      {importedCount > 0 && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-green-400 text-sm flex items-center gap-2">
          <Check size={16} /> {importedCount} plat{importedCount > 1 ? 's' : ''} ajouté{importedCount > 1 ? 's' : ''} au menu !
        </div>
      )}

      {/* GOOGLE MAPS */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <button
          onClick={() => setExpandedSection(expandedSection === 'google' ? null : 'google')}
          className="w-full flex items-center justify-between p-5 hover:bg-zinc-800/30 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-500/10 rounded-xl flex items-center justify-center">
              <MapPin size={18} className="text-blue-400" />
            </div>
            <div className="text-left">
              <p className="font-semibold text-white">Google Maps</p>
              <p className="text-xs text-zinc-500">Adresse, téléphone, horaires, prix, photos</p>
            </div>
          </div>
          {expandedSection === 'google' ? <ChevronUp size={16} className="text-zinc-500" /> : <ChevronDown size={16} className="text-zinc-500" />}
        </button>

        {expandedSection === 'google' && (
          <div className="px-5 pb-5 border-t border-zinc-800 pt-4 space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  value={googleQuery}
                  onChange={e => setGoogleQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && scrapeGoogle()}
                  placeholder="Ex: Restaurant Saada Casablanca"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary-500 transition"
                />
              </div>
              <button
                onClick={scrapeGoogle}
                disabled={scrapingGoogle}
                className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 shrink-0"
              >
                {scrapingGoogle ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                {scrapingGoogle ? 'Recherche...' : 'Chercher'}
              </button>
            </div>

            {googleResult && (
              <div className="bg-zinc-950 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-bold text-white">{googleResult.name}</p>
                    {googleResult.description && <p className="text-xs text-zinc-400 mt-0.5 line-clamp-2">{googleResult.description}</p>}
                    <div className="flex flex-wrap gap-3 mt-2 text-xs text-zinc-500">
                      {googleResult.phone && <span>📞 {googleResult.phone}</span>}
                      {googleResult.address && <span>📍 {googleResult.address}</span>}
                      {googleResult.avg_price_mad && <span>💰 ~{googleResult.avg_price_mad} MAD</span>}
                      {googleResult.rating && <span>⭐ {googleResult.rating}</span>}
                    </div>
                    {(googleResult.cuisine_tags ?? []).length > 0 && (
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {googleResult.cuisine_tags!.map(t => (
                          <span key={t} className="bg-zinc-800 text-zinc-300 text-[10px] px-2 py-0.5 rounded-full">{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={applyGoogleInfo}
                    className="bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 ml-3"
                  >
                    Appliquer
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* INSTAGRAM */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <button
          onClick={() => setExpandedSection(expandedSection === 'instagram' ? null : 'instagram')}
          className="w-full flex items-center justify-between p-5 hover:bg-zinc-800/30 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-pink-500/10 rounded-xl flex items-center justify-center">
              <Instagram size={18} className="text-pink-400" />
            </div>
            <div className="text-left">
              <p className="font-semibold text-white">Instagram</p>
              <p className="text-xs text-zinc-500">Photos de plats, descriptions, prix depuis les posts</p>
            </div>
          </div>
          {expandedSection === 'instagram' ? <ChevronUp size={16} className="text-zinc-500" /> : <ChevronDown size={16} className="text-zinc-500" />}
        </button>

        {expandedSection === 'instagram' && (
          <div className="px-5 pb-5 border-t border-zinc-800 pt-4 space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">@</span>
                <input
                  value={instaQuery}
                  onChange={e => setInstaQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && scrapeInstagram()}
                  placeholder="nom_du_compte"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-pink-500 transition"
                />
              </div>
              <button
                onClick={scrapeInstagram}
                disabled={scrapingInsta}
                className="bg-pink-600 hover:bg-pink-500 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 shrink-0"
              >
                {scrapingInsta ? <Loader2 size={14} className="animate-spin" /> : <Instagram size={14} />}
                {scrapingInsta ? 'Scraping...' : 'Importer'}
              </button>
            </div>

            {instaResult && (
              <div className="bg-zinc-950 rounded-xl p-4 space-y-3">
                <div>
                  <p className="font-bold text-white">@{instaResult.profile}</p>
                  {instaResult.bio && <p className="text-xs text-zinc-400 mt-0.5">{instaResult.bio}</p>}
                </div>
                {(instaResult.images ?? []).length > 0 && (
                  <div className="grid grid-cols-4 gap-2">
                    {(instaResult.images ?? []).slice(0, 8).map((img, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={i} src={img.url} alt="" className="w-full aspect-square object-cover rounded-lg" />
                    ))}
                  </div>
                )}
                <p className="text-xs text-zinc-500">{(instaResult.menuSuggestions ?? []).length} plats potentiels détectés dans les captions</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* TIKTOK */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <button
          onClick={() => setExpandedSection(expandedSection === 'tiktok' ? null : 'tiktok')}
          className="w-full flex items-center justify-between p-5 hover:bg-zinc-800/30 transition"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-zinc-700/50 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-xs">TT</span>
            </div>
            <div className="text-left">
              <p className="font-semibold text-white">TikTok</p>
              <p className="text-xs text-zinc-500">Vidéos de plats, descriptions, prix depuis les vidéos</p>
            </div>
          </div>
          {expandedSection === 'tiktok' ? <ChevronUp size={16} className="text-zinc-500" /> : <ChevronDown size={16} className="text-zinc-500" />}
        </button>

        {expandedSection === 'tiktok' && (
          <div className="px-5 pb-5 border-t border-zinc-800 pt-4 space-y-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">@</span>
                <input
                  value={tiktokQuery}
                  onChange={e => setTiktokQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && scrapeTiktok()}
                  placeholder="nom_du_compte"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-500 transition"
                />
              </div>
              <button
                onClick={scrapeTiktok}
                disabled={scrapingTiktok}
                className="bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-sm font-medium transition flex items-center gap-2 shrink-0"
              >
                {scrapingTiktok ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                {scrapingTiktok ? 'Scraping...' : 'Importer'}
              </button>
            </div>

            {tiktokResult && (
              <div className="bg-zinc-950 rounded-xl p-4 space-y-2">
                <p className="font-bold text-white">@{tiktokResult.profile}</p>
                {tiktokResult.bio && <p className="text-xs text-zinc-400">{tiktokResult.bio}</p>}
                <p className="text-xs text-zinc-500">{(tiktokResult.menuSuggestions ?? []).length} plats potentiels détectés</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SUGGESTIONS DE PLATS */}
      {allSuggestions.length > 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-white">Plats détectés</h3>
              <p className="text-xs text-zinc-500 mt-0.5">{allSuggestions.length} plats · {selectedItems.size} sélectionnés</p>
            </div>
            <div className="flex gap-2">
              <button onClick={selectAll} className="text-xs text-primary-400 hover:text-primary-300 transition">Tout sélectionner</button>
              <button
                onClick={() => setSelectedItems(new Set())}
                className="text-xs text-zinc-500 hover:text-zinc-300 transition"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="divide-y divide-zinc-800/50 max-h-80 overflow-y-auto">
            {allSuggestions.map((item, i) => (
              <div
                key={i}
                onClick={() => toggleItem(i)}
                className={`flex items-center gap-3 px-5 py-3 cursor-pointer transition ${
                  selectedItems.has(i) ? 'bg-primary-500/5' : 'hover:bg-zinc-800/30'
                }`}
              >
                <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition ${
                  selectedItems.has(i) ? 'bg-primary-500 border-primary-500' : 'border-zinc-600'
                }`}>
                  {selectedItems.has(i) && <Check size={11} className="text-white" />}
                </div>
                {item.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image_url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium truncate">{item.name}</p>
                  <p className="text-xs text-zinc-500">{item.source}</p>
                </div>
                {item.price && (
                  <span className="text-sm font-bold text-primary-400 shrink-0">{item.price} MAD</span>
                )}
                {!item.price && (
                  <span className="text-xs text-zinc-600 shrink-0">Prix à définir</span>
                )}
              </div>
            ))}
          </div>

          {selectedItems.size > 0 && (
            <div className="p-4 border-t border-zinc-800">
              <button
                onClick={importSelected}
                disabled={importing}
                className="w-full bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white py-3 rounded-xl font-medium transition flex items-center justify-center gap-2"
              >
                {importing ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                {importing ? 'Import en cours...' : `Ajouter ${selectedItems.size} plat${selectedItems.size > 1 ? 's' : ''} au menu`}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
