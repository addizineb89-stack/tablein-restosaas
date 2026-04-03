'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Edit2, Trash2, Image as ImageIcon, Loader2, X, Check, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase'
import type { MenuItem } from '@/lib/database.types'

const CATEGORIES = ['Plats', 'Burger', 'Wrap', 'Pizza', 'Salade', 'Accompagnements', 'Desserts', 'Boissons']

type FormData = {
  name: string
  description: string
  price: string
  category: string
  image_url: string
  is_available: boolean
}

const EMPTY_FORM: FormData = {
  name: '', description: '', price: '', category: 'Plats', image_url: '', is_available: true
}

export default function MenuManagement() {
  const [items, setItems] = useState<MenuItem[]>([])
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [generatingDesc, setGeneratingDesc] = useState(false)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('Tous')
  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)
  const [form, setForm] = useState<FormData>(EMPTY_FORM)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: restaurant } = await supabase
        .from('restaurants')
        .select('id')
        .eq('owner_id', user.id)
        .single()

      if (!restaurant) { setLoading(false); return }

      const restoId = (restaurant as { id: string }).id
      setRestaurantId(restoId)
      const { data: menuData } = await supabase
        .from('menu_items')
        .select('*')
        .eq('restaurant_id', restoId)
        .order('sort_order')
        .order('created_at')
      setItems((menuData as MenuItem[] | null) ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const categories = ['Tous', ...Array.from(new Set(items.map(i => i.category)))]

  const filtered = items.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase())
    const matchCat = activeCategory === 'Tous' || item.category === activeCategory
    return matchSearch && matchCat
  })

  function openCreate() {
    setEditingItem(null)
    setForm(EMPTY_FORM)
    setShowModal(true)
  }

  function openEdit(item: MenuItem) {
    setEditingItem(item)
    setForm({
      name: item.name,
      description: item.description ?? '',
      price: String(item.price),
      category: item.category,
      image_url: item.image_url ?? '',
      is_available: item.is_available,
    })
    setShowModal(true)
  }

  async function generateDescription() {
    if (!form.name) return
    setGeneratingDesc(true)
    try {
      const res = await fetch('/api/ai/generate-description', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, category: form.category }),
      })
      const data = await res.json()
      if (data.description) setForm(f => ({ ...f, description: data.description }))
    } catch {}
    setGeneratingDesc(false)
  }

  async function handleSave() {
    if (!restaurantId || !form.name || !form.price) return
    setSaving(true)
    const supabase = createClient()

    const payload = {
      name: form.name,
      description: form.description || null,
      price: parseFloat(form.price),
      category: form.category,
      image_url: form.image_url || null,
      is_available: form.is_available,
    }

    if (editingItem) {
      const { data: updated } = await supabase.from('menu_items').update(payload).eq('id', editingItem.id).select().single()
      if (updated) setItems(prev => prev.map(i => i.id === editingItem.id ? updated as MenuItem : i))
    } else {
      const { data: created } = await supabase.from('menu_items').insert({ restaurant_id: restaurantId, ...payload }).select().single()
      if (created) setItems(prev => [...prev, created as MenuItem])
    }

    setSaving(false)
    setShowModal(false)
  }

  async function handleDelete(id: string) {
    if (!confirm('Supprimer cet article ?')) return
    const supabase = createClient()
    await supabase.from('menu_items').delete().eq('id', id)
    setItems(prev => prev.filter(i => i.id !== id))
  }

  async function toggleAvailability(item: MenuItem) {
    const supabase = createClient()
    await supabase.from('menu_items').update({ is_available: !item.is_available }).eq('id', item.id)
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, is_available: !i.is_available } : i))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Gestion du menu</h1>
          <p className="text-zinc-400 text-sm">{items.length} articles · {items.filter(i => i.is_available).length} disponibles</p>
        </div>
        <button
          onClick={openCreate}
          className="bg-primary-500 hover:bg-primary-400 transition text-white px-5 py-2.5 rounded-xl font-medium flex items-center justify-center gap-2"
        >
          <Plus size={18} /> Ajouter un plat
        </button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-zinc-800 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 h-4 w-4" />
            <input
              type="text"
              placeholder="Rechercher un plat..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-primary-500 transition"
            />
          </div>
          <div className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                  activeCategory === cat ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center text-zinc-500">
            <ImageIcon className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>Aucun article trouvé.</p>
          </div>
        ) : (
          <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(item => (
              <div key={item.id} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex gap-4 group hover:border-zinc-700 transition">
                {item.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image_url} alt={item.name} className="w-20 h-20 rounded-xl object-cover shrink-0" />
                ) : (
                  <div className="w-20 h-20 bg-zinc-800 rounded-xl shrink-0 flex items-center justify-center text-zinc-600">
                    <ImageIcon size={24} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <h3 className="font-bold text-white text-sm line-clamp-1">{item.name}</h3>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-1">
                      <button onClick={() => openEdit(item)} className="text-zinc-500 hover:text-primary-400 transition">
                        <Edit2 size={13} />
                      </button>
                      <button onClick={() => handleDelete(item.id)} className="text-zinc-500 hover:text-red-400 transition">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  {item.description && (
                    <p className="text-xs text-zinc-500 line-clamp-1 mb-1">{item.description}</p>
                  )}
                  <p className="text-xs text-zinc-500 mb-2">{item.category}</p>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-primary-400">{item.price} MAD</span>
                    <button
                      onClick={() => toggleAvailability(item)}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition ${
                        item.is_available
                          ? 'bg-green-500/10 text-green-400 hover:bg-red-500/10 hover:text-red-400'
                          : 'bg-red-500/10 text-red-400 hover:bg-green-500/10 hover:text-green-400'
                      }`}
                    >
                      {item.is_available ? 'Disponible' : 'Indisponible'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Ajouter / Modifier */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-md p-6 animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">
                {editingItem ? 'Modifier le plat' : 'Ajouter un plat'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-zinc-500 hover:text-zinc-300 transition">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Nom du plat *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition"
                  placeholder="Ex: Burger Classic"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-zinc-400">Description</label>
                  <button
                    type="button"
                    onClick={generateDescription}
                    disabled={!form.name || generatingDesc}
                    className="flex items-center gap-1 text-xs text-primary-400 hover:text-primary-300 disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    {generatingDesc
                      ? <Loader2 size={11} className="animate-spin" />
                      : <Sparkles size={11} />
                    }
                    {generatingDesc ? 'Génération...' : 'Générer avec Gemini'}
                  </button>
                </div>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={2}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition resize-none"
                  placeholder="Ingrédients, allergènes... ou cliquez sur Générer"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Prix (MAD) *</label>
                  <input
                    type="number"
                    value={form.price}
                    onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition"
                    placeholder="0.00"
                    min="0"
                    step="0.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Catégorie</label>
                  <select
                    value={form.category}
                    onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">URL image</label>
                <input
                  type="url"
                  value={form.image_url}
                  onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-primary-500 transition"
                  placeholder="https://..."
                />
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <div
                  onClick={() => setForm(f => ({ ...f, is_available: !f.is_available }))}
                  className={`w-10 h-5 rounded-full transition-colors relative ${form.is_available ? 'bg-primary-500' : 'bg-zinc-700'}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.is_available ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </div>
                <span className="text-sm text-zinc-300">Disponible à la commande</span>
              </label>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 border border-zinc-700 hover:bg-zinc-800 px-4 py-2.5 rounded-xl font-medium text-zinc-300 transition"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !form.name || !form.price}
                className="flex-1 bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl font-medium transition flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                {saving ? 'Enregistrement...' : editingItem ? 'Modifier' : 'Ajouter'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
