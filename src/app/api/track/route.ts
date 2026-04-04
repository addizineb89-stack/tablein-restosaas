import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// POST /api/track { restaurant_id, event_type, visitor_id? }
// event_type: 'page_view' | 'call_click' | 'whatsapp_click' | 'view_click'
export async function POST(req: NextRequest) {
  try {
    const { restaurant_id, event_type, visitor_id } = await req.json()
    if (!restaurant_id || !event_type) return NextResponse.json({ ok: false })

    // Deduplicate page_view: one per visitor per day
    if (event_type === 'page_view' && visitor_id) {
      const today = new Date().toISOString().split('T')[0]
      const { count } = await sb.from('analytics_events')
        .select('*', { count: 'exact', head: true })
        .eq('restaurant_id', restaurant_id)
        .eq('event_type', 'page_view')
        .eq('visitor_id', visitor_id)
        .gte('created_at', today)
      if ((count ?? 0) > 0) return NextResponse.json({ ok: true, deduped: true })
    }

    await sb.from('analytics_events').insert({
      restaurant_id,
      event_type,
      visitor_id: visitor_id || null,
    })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false })
  }
}

// GET /api/track?restaurant_id=xxx — stats for dashboard
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const restaurant_id = searchParams.get('restaurant_id')
  if (!restaurant_id) return NextResponse.json({ error: 'restaurant_id required' }, { status: 400 })

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString()

  const [
    { data: thisMonth },
    { data: prevMonth },
  ] = await Promise.all([
    sb.from('analytics_events').select('event_type').eq('restaurant_id', restaurant_id).gte('created_at', monthStart),
    sb.from('analytics_events').select('event_type').eq('restaurant_id', restaurant_id).gte('created_at', prevMonthStart).lt('created_at', monthStart),
  ])

  function countByType(rows: { event_type: string }[] | null) {
    const counts: Record<string, number> = { page_view: 0, call_click: 0, whatsapp_click: 0, view_click: 0 }
    for (const r of rows ?? []) counts[r.event_type] = (counts[r.event_type] || 0) + 1
    return counts
  }

  return NextResponse.json({
    this_month: countByType(thisMonth),
    prev_month: countByType(prevMonth),
  })
}
