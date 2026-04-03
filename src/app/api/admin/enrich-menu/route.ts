import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const PLATFORM_OWNER_ID = '00000000-0000-0000-0000-000000000001'

// Scrape website with Firecrawl
async function scrapeWebsite(url: string, firecrawlKey: string): Promise<string | null> {
  try {
    const res = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${firecrawlKey}`,
      },
      body: JSON.stringify({
        url,
        formats: ['markdown'],
        onlyMainContent: true,
        timeout: 15000,
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    return data?.data?.markdown || null
  } catch {
    return null
  }
}

// Extract menu with Gemini AI
async function extractMenuWithAI(content: string, restaurantName: string, geminiKey: string) {
  const prompt = `Tu es un expert en extraction de données de menus de restaurant.

Voici le contenu du site web du restaurant "${restaurantName}":
---
${content.slice(0, 8000)}
---

Extrais les plats du menu au format JSON. Pour chaque plat, donne:
- name: nom du plat (string)
- description: description courte (string ou null)
- price: prix en MAD (number, mettre 0 si non trouvé)
- category: catégorie (ex: "Entrées", "Plats", "Desserts", "Boissons", "Pizza", "Burger", etc.)

Réponds UNIQUEMENT avec un tableau JSON valide, rien d'autre.
Exemple: [{"name":"Couscous Royal","description":"Avec légumes et viande","price":85,"category":"Plats"}]

Si aucun plat n'est trouvé, réponds: []`

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 4096 },
        }),
      }
    )
    const data = await res.json()
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) return []
    return JSON.parse(jsonMatch[0])
  } catch {
    return []
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { secret, action } = body

  if (secret?.trim() !== process.env.ADMIN_SECRET?.trim()) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // ── LIST: get restaurants with websites ────────────────────────────────────
  if (action === 'list') {
    const { limit = 50 } = body
    const { data, error } = await supabase
      .from('restaurants')
      .select('id, name, address')
      .eq('owner_id', PLATFORM_OWNER_ID)
      .eq('is_active', true)
      .not('address', 'is', null)
      .limit(limit)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ restaurants: data ?? [] })
  }

  // ── SCRAPE + EXTRACT: single restaurant ────────────────────────────────────
  if (action === 'scrape') {
    const { restaurantId, websiteUrl } = body
    const firecrawlKey = process.env.FIRECRAWL_API_KEY
    const geminiKey = process.env.GOOGLE_GEMINI_API_KEY

    if (!firecrawlKey) return NextResponse.json({ error: 'FIRECRAWL_API_KEY manquant' }, { status: 500 })
    if (!geminiKey) return NextResponse.json({ error: 'GOOGLE_GEMINI_API_KEY manquant' }, { status: 500 })

    // Get restaurant name
    const { data: resto } = await supabase
      .from('restaurants')
      .select('name')
      .eq('id', restaurantId)
      .single()

    if (!resto) return NextResponse.json({ error: 'Restaurant introuvable' }, { status: 404 })

    // Scrape website
    const content = await scrapeWebsite(websiteUrl, firecrawlKey)
    if (!content || content.length < 100) {
      return NextResponse.json({ menuItems: 0, error: 'Contenu insuffisant' })
    }

    // Extract menu
    const menuItems = await extractMenuWithAI(content, resto.name, geminiKey)
    if (!menuItems || menuItems.length === 0) {
      return NextResponse.json({ menuItems: 0, message: 'Aucun plat trouvé' })
    }

    // Save menu items to Supabase
    const items = menuItems.map((item: { name: string; description?: string; price?: number; category?: string }) => ({
      restaurant_id: restaurantId,
      name: item.name,
      description: item.description || null,
      price: item.price || 0,
      category: item.category || 'Menu',
      is_available: true,
      sort_order: 0,
    }))

    const { error: insertError } = await supabase
      .from('menu_items')
      .upsert(items, { onConflict: 'restaurant_id,name', ignoreDuplicates: true })

    if (insertError) {
      return NextResponse.json({ menuItems: 0, error: insertError.message }, { status: 500 })
    }

    return NextResponse.json({ menuItems: items.length, restaurantName: resto.name })
  }

  // ── BULK SEARCH: find restaurant website via Google search ────────────────
  if (action === 'search-website') {
    const { restaurantName, city } = body
    // Try to find the restaurant website via Firecrawl search
    const firecrawlKey = process.env.FIRECRAWL_API_KEY
    if (!firecrawlKey) return NextResponse.json({ website: null })

    try {
      const res = await fetch('https://api.firecrawl.dev/v1/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${firecrawlKey}`,
        },
        body: JSON.stringify({
          query: `site officiel restaurant "${restaurantName}" ${city || 'Casablanca'} menu`,
          limit: 1,
        }),
      })
      if (!res.ok) return NextResponse.json({ website: null })
      const data = await res.json()
      const url = data?.data?.[0]?.url || null
      return NextResponse.json({ website: url })
    } catch {
      return NextResponse.json({ website: null })
    }
  }

  return NextResponse.json({ error: 'Action invalide' }, { status: 400 })
}
