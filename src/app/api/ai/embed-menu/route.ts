import { NextRequest, NextResponse } from 'next/server'
import { generateEmbedding } from '@/lib/gemini'
import { createClient } from '@supabase/supabase-js'

// POST /api/ai/embed-menu
// Body: { restaurant_id: string }
// Génère et stocke les embeddings pour tous les plats d'un restaurant
export async function POST(request: NextRequest) {
  const { restaurant_id } = await request.json()

  if (!restaurant_id) {
    return NextResponse.json({ error: 'restaurant_id requis' }, { status: 400 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Récupérer tous les plats sans embedding
  const { data: items } = await supabase
    .from('menu_items')
    .select('id, name, description, category')
    .eq('restaurant_id', restaurant_id)
    .eq('is_available', true)

  if (!items || items.length === 0) {
    return NextResponse.json({ message: 'Aucun plat à traiter', count: 0 })
  }

  let processed = 0
  const errors: string[] = []

  for (const item of items as { id: string; name: string; description: string | null; category: string }[]) {
    try {
      // Créer le texte à embedder: nom + description + catégorie
      const text = [item.name, item.description, item.category].filter(Boolean).join(' — ')
      const embedding = await generateEmbedding(text)

      await supabase
        .from('menu_items')
        .update({ embedding: JSON.stringify(embedding) })
        .eq('id', item.id)

      processed++
      // Pause pour éviter rate limiting
      await new Promise(r => setTimeout(r, 100))
    } catch (err) {
      errors.push(`${item.name}: ${String(err)}`)
    }
  }

  return NextResponse.json({ processed, total: items.length, errors })
}
