import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyCmiCallback, isCmiSuccess } from '@/lib/cmi'

// CMI posts to this URL server-to-server after payment
// Must return "ACTION=POSTAUTH" on success or "ACTION=FAILURE" on error
export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const body: Record<string, string> = {}
  formData.forEach((value, key) => { body[key] = String(value) })

  // Verify hash authenticity
  if (!verifyCmiCallback(body)) {
    console.error('[CMI callback] Hash mismatch', body)
    return new NextResponse('ACTION=FAILURE', { status: 400, headers: { 'Content-Type': 'text/plain' } })
  }

  const orderId = body['oid']
  const success = isCmiSuccess(body)

  // Use service role to bypass RLS
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Update payment record
  await supabase.from('payments').update({
    status: success ? 'paid' : 'failed',
    cmi_response: body,
    paid_at: success ? new Date().toISOString() : null,
  }).eq('order_id', orderId)

  if (success) {
    // Get the payment to know what to activate
    const { data: payment } = await supabase
      .from('payments')
      .select('restaurant_id, type, plan, amount')
      .eq('order_id', orderId)
      .single()

    if (payment) {
      const p = payment as { restaurant_id: string; type: string; plan: string | null; amount: number }

      if (p.type === 'subscription' && p.plan) {
        // Get plan_id
        const { data: planData } = await supabase
          .from('subscription_plans')
          .select('id')
          .eq('name', p.plan)
          .single()

        const periodEnd = new Date()
        periodEnd.setMonth(periodEnd.getMonth() + 1)

        // Upsert subscription
        const { data: existingSub } = await supabase
          .from('subscriptions')
          .select('id')
          .eq('restaurant_id', p.restaurant_id)
          .single()

        if (existingSub) {
          await supabase.from('subscriptions').update({
            plan_id: (planData as { id: string }).id,
            status: 'active',
            current_period_start: new Date().toISOString(),
            current_period_end: periodEnd.toISOString(),
          }).eq('restaurant_id', p.restaurant_id)
        } else {
          await supabase.from('subscriptions').insert({
            restaurant_id: p.restaurant_id,
            plan_id: (planData as { id: string }).id,
            status: 'active',
            current_period_start: new Date().toISOString(),
            current_period_end: periodEnd.toISOString(),
          })
        }

        // Trigger n8n WhatsApp automation
        const n8nUrl = process.env.N8N_WEBHOOK_URL
        if (n8nUrl) {
          const { data: resto } = await supabase
            .from('restaurants')
            .select('name, phone, whatsapp')
            .eq('id', p.restaurant_id)
            .single()

          if (resto) {
            const r = resto as { name: string; phone: string | null; whatsapp: string | null }
            fetch(n8nUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                restaurant_name: r.name,
                phone: r.whatsapp || r.phone,
                plan: p.plan,
                amount: p.amount,
                activated_at: new Date().toISOString(),
                expires_at: periodEnd.toISOString(),
              }),
            }).catch(err => console.error('[n8n trigger] Failed:', err))
          }
        }
      }

      if (p.type === 'setup') {
        // Mark restaurant as setup_paid + activate
        await supabase.from('restaurants').update({
          is_active: true,
          is_verified: true,
        }).eq('id', p.restaurant_id)
      }
    }
  }

  // CMI requires this exact response
  return new NextResponse(success ? 'ACTION=POSTAUTH' : 'ACTION=FAILURE', {
    status: 200,
    headers: { 'Content-Type': 'text/plain' },
  })
}
