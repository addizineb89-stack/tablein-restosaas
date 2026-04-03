import { NextRequest, NextResponse } from 'next/server'
import { generateEmbedding } from '@/lib/gemini'
import { createClient } from '@supabase/supabase-js'

// POST /api/ai/search
// Body: { query: string, restaurant_id: string }
// Recherche sémantique dans le menu via embeddings Gemini + pgvector Supabase
export async function POST(request: NextRequest) {
  const { query, restaurant_id } = await request.json()

  if (!query || !restaurant_id) {
    return NextResponse.json({ error: 'query et restaurant_id requis' }, { status: 400 })
  }

  if (!process.env.GOOGLE_GEMINI_API_KEY) {
    return NextResponse.json({ error: 'GOOGLE_GEMINI_API_KEY manquant' }, { status: 500 })
  }

  try {
    // Générer l'embedding de la requête client
    const queryEmbedding = await generateEmbedding(query)

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    // Recherche par similarité via la fonction pgvector
    const { data, error } = await supabase.rpc('search_menu_items', {
      query_embedding: queryEmbedding,
      restaurant_id_filter: restaurant_id,
      match_threshold: 0.5,
      match_count: 8,
    })

    if (error) {
      console.error('[semantic search] rpc error:', error)
      // Fallback: recherche textuelle simple si pgvector non configuré
      const { data: fallback } = await supabase
        .from('menu_items')
        .select('*')
        .eq('restaurant_id', restaurant_id)
        .eq('is_available', true)
        .ilike('name', `%${query}%`)
        .limit(8)
      return NextResponse.json({ items: fallback ?? [], fallback: true })
    }

    return NextResponse.json({ items: data ?? [] })
  } catch (err) {
    console.error('[Gemini semantic search]', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
