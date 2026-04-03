import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const ADMIN_SECRET = process.env.ADMIN_SECRET ?? 'admin1234'

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

// POST /api/admin/activate-subscription
// Body: { secret, restaurant_id, plan, months? }
export async function POST(request: NextRequest) {
  const { secret, restaurant_id, plan = 'pro', months = 1 } = await request.json()

  if (secret !== ADMIN_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const supabase = getAdminClient()

  // Get plan_id
  const { data: planData } = await supabase
    .from('subscription_plans')
    .select('id, price_mad')
    .eq('name', plan)
    .single()

  if (!planData) return NextResponse.json({ error: 'Plan introuvable' }, { status: 404 })
  const p = planData as { id: string; price_mad: number }

  const now = new Date()
  const periodEnd = new Date(now)
  periodEnd.setMonth(periodEnd.getMonth() + months)

  // Upsert subscription
  const { data: existingSub } = await supabase
    .from('subscriptions')
    .select('id')
    .eq('restaurant_id', restaurant_id)
    .maybeSingle()

  if (existingSub) {
    await supabase.from('subscriptions').update({
      plan_id: p.id,
      status: 'active',
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
    }).eq('restaurant_id', restaurant_id)
  } else {
    await supabase.from('subscriptions').insert({
      restaurant_id,
      plan_id: p.id,
      status: 'active',
      current_period_start: now.toISOString(),
      current_period_end: periodEnd.toISOString(),
    })
  }

  // Activate restaurant
  await supabase.from('restaurants').update({ is_active: true }).eq('id', restaurant_id)

  // Get restaurant info for n8n webhook
  const { data: resto } = await supabase
    .from('restaurants')
    .select('name, phone, whatsapp')
    .eq('id', restaurant_id)
    .single()

  const r = resto as { name: string; phone: string | null; whatsapp: string | null } | null

  // Trigger n8n webhook if configured
  const n8nWebhook = process.env.N8N_WEBHOOK_SUBSCRIPTION
  if (n8nWebhook && r) {
    try {
      await fetch(n8nWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurant_id,
          restaurant_name: r.name,
          phone: r.whatsapp ?? r.phone,
          plan,
          amount: p.price_mad,
          activated_at: now.toISOString(),
          expires_at: periodEnd.toISOString(),
          // n8n utilisera expires_at pour planifier le rappel J-1
        }),
      })
    } catch (e) {
      console.error('[n8n webhook] failed:', e)
      // Ne pas bloquer si n8n est indisponible
    }
  }

  return NextResponse.json({
    success: true,
    expires_at: periodEnd.toISOString(),
    plan,
    restaurant_name: r?.name,
  })
}
