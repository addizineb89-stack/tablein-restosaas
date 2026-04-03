import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient as createServerClient } from '@/lib/supabase-server'
import { buildCmiForm, CMI_GATEWAY_URL } from '@/lib/cmi'

// POST /api/payment/cmi/initiate
// Body: { type: 'subscription' | 'setup', plan?: 'starter' | 'pro' | 'enterprise' }
export async function POST(request: NextRequest) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  const { type, plan } = await request.json()

  // Get restaurant + owner info
  const { data: resto } = await supabase
    .from('restaurants')
    .select('id, name, phone')
    .eq('owner_id', user.id)
    .single()

  if (!resto) return NextResponse.json({ error: 'Restaurant introuvable' }, { status: 404 })

  const r = resto as { id: string; name: string; phone: string | null }

  // Determine amount
  const PRICES: Record<string, number> = {
    setup:      500,
    starter:    299,
    pro:        599,
    enterprise: 999,
  }

  const productKey = type === 'setup' ? 'setup' : (plan ?? 'pro')
  const amount = PRICES[productKey] ?? 599

  const descriptions: Record<string, string> = {
    setup:      `Setup Tablein — ${r.name}`,
    starter:    `Abonnement Starter — ${r.name}`,
    pro:        `Abonnement Pro — ${r.name}`,
    enterprise: `Abonnement Enterprise — ${r.name}`,
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const orderId = `${r.id.slice(0, 8)}-${type}-${Date.now()}`

  // Save pending payment in DB
  await supabase.from('payments').insert({
    restaurant_id: r.id,
    order_id: orderId,
    type,
    plan: type === 'setup' ? null : productKey,
    amount,
    status: 'pending',
  }).select()

  const formFields = buildCmiForm({
    orderId,
    amount,
    description: descriptions[productKey],
    customerName: user.user_metadata?.full_name ?? r.name,
    customerEmail: user.email ?? '',
    customerPhone: r.phone ?? '',
    okUrl: `${baseUrl}/fr/payment/success?oid=${orderId}`,
    failUrl: `${baseUrl}/fr/payment/fail?oid=${orderId}`,
  })

  return NextResponse.json({ gatewayUrl: CMI_GATEWAY_URL, fields: formFields })
}
