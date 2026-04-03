import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const { restaurant_id, visitor_id } = await req.json()
    if (!restaurant_id || !visitor_id) return NextResponse.json({ ok: false })

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )

    // Deduplicate: one view per visitor per restaurant per day
    const today = new Date().toISOString().split('T')[0]
    const { data: existing } = await supabase
      .from('page_views')
      .select('id')
      .eq('restaurant_id', restaurant_id)
      .eq('visitor_id', visitor_id)
      .gte('created_at', today)
      .limit(1)

    if (!existing?.length) {
      await supabase.from('page_views').insert({ restaurant_id, visitor_id })
    }

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false })
  }
}
