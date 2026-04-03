import { NextRequest, NextResponse } from 'next/server'
import { geminiFlash } from '@/lib/gemini'

// POST /api/ai/generate-description
// Body: { name: string, category?: string, restaurantName?: string }
// Retourne une description appétissante générée par Gemini
export async function POST(request: NextRequest) {
  const { name, category, restaurantName } = await request.json()

  if (!name) {
    return NextResponse.json({ error: 'name requis' }, { status: 400 })
  }

  if (!process.env.GOOGLE_GEMINI_API_KEY) {
    return NextResponse.json({ error: 'GOOGLE_GEMINI_API_KEY manquant' }, { status: 500 })
  }

  const prompt = `Tu es un expert en rédaction de menus pour restaurants marocains.
Génère UNE SEULE description courte, appétissante et commerciale pour ce plat.

Plat: "${name}"
${category ? `Catégorie: ${category}` : ''}
${restaurantName ? `Restaurant: ${restaurantName}` : ''}

RÈGLES STRICTES:
- Exactement UNE phrase, maximum 70 caractères
- En français, ton chaleureux et gourmand
- Mentionne la texture ou les ingrédients clés
- Adapté au marché marocain
- Pas de numérotation, pas de liste, pas de guillemets, pas d'explication
- Commence directement par la description

Exemple valide: "steak haché juteux, sauce maison et légumes croquants"
Exemple invalide: "1. Description: steak haché..."

Réponds UNIQUEMENT avec la description, rien d'autre.`

  try {
    const result = await geminiFlash.generateContent(prompt)
    const description = result.response.text().trim().replace(/^["']|["']$/g, '')

    return NextResponse.json({ description })
  } catch (err) {
    console.error('[Gemini generate-description]', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
