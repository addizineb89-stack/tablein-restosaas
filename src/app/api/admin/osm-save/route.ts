import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const PLATFORM_OWNER_ID = '00000000-0000-0000-0000-000000000001'

export async function POST(request: NextRequest) {
  const { secret, restaurants } = await request.json()

  if (secret?.trim() !== process.env.ADMIN_SECRET?.trim()) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Créer le compte plateforme si inexistant
  await supabase.from('profiles').upsert({
    id: PLATFORM_OWNER_ID,
    full_name: 'Tablein Platform',
    email: 'platform@tablein.ma',
  }, { onConflict: 'id' })

  // Le client envoie déjà des lots de 50 — on fait un seul upsert
  const batch = restaurants.map((r: Record<string, unknown>) => ({ ...r, owner_id: PLATFORM_OWNER_ID }))

  const { error } = await supabase
    .from('restaurants')
    .upsert(batch, { onConflict: 'slug', ignoreDuplicates: true })

  if (error) {
    return NextResponse.json({ imported: 0, error: error.message }, { status: 500 })
  }

  return NextResponse.json({ imported: batch.length })
}
