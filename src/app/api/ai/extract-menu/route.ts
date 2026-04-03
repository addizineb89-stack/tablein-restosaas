import { NextRequest, NextResponse } from 'next/server'
import { geminiFlash } from '@/lib/gemini'

// POST /api/ai/extract-menu
// Body: { captions: string[], source: 'instagram' | 'tiktok', restaurantName?: string }
// Retourne des suggestions de plats structurées et propres générées par Gemini
export async function POST(request: NextRequest) {
  const { captions, source, restaurantName } = await request.json()

  if (!captions || !Array.isArray(captions) || captions.length === 0) {
    return NextResponse.json({ error: 'captions requis' }, { status: 400 })
  }

  if (!process.env.GOOGLE_GEMINI_API_KEY) {
    return NextResponse.json({ error: 'GOOGLE_GEMINI_API_KEY manquant' }, { status: 500 })
  }

  const captionsText = captions
    .filter(Boolean)
    .slice(0, 20)
    .map((c, i) => `Caption ${i + 1}: ${c}`)
    .join('\n\n')

  const prompt = `Tu es un expert en restauration marocaine. Analyse ces captions ${source === 'instagram' ? 'Instagram' : 'TikTok'} d'un restaurant${restaurantName ? ` appelé "${restaurantName}"` : ''} et extrais les plats du menu.

CAPTIONS:
${captionsText}

INSTRUCTIONS:
- Extrais uniquement les noms de plats réels mentionnés dans les captions
- Génère un nom propre et commercial en français (pas de hashtags, emojis ou phrases)
- Estime le prix en MAD selon le marché marocain (entre 30 et 500 MAD)
- Choisis la catégorie parmi: Plats, Burger, Pizza, Salade, Wrap, Desserts, Boissons, Accompagnements
- Génère une courte description appétissante en français (max 60 caractères)
- Retourne maximum 12 plats uniques et pertinents

Réponds UNIQUEMENT avec un JSON valide, sans markdown, sans explication:
[
  {
    "name": "Nom du plat",
    "price": 120,
    "category": "Plats",
    "description": "Description courte et appétissante"
  }
]`

  try {
    const result = await geminiFlash.generateContent(prompt)
    const text = result.response.text().trim()

    // Extraire le JSON de la réponse
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) {
      return NextResponse.json({ error: 'Gemini n\'a pas retourné de JSON valide', raw: text }, { status: 500 })
    }

    const items = JSON.parse(jsonMatch[0]) as {
      name: string
      price: number
      category: string
      description: string
    }[]

    return NextResponse.json({ items })
  } catch (err) {
    console.error('[Gemini extract-menu]', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
