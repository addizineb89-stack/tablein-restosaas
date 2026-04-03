import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const ADMIN_SECRET = process.env.ADMIN_SECRET ?? 'admin1234'

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

function makeSlug(name: string): string {
  return name.toLowerCase()
    .replace(/[àáâãäå]/g, 'a').replace(/[èéêë]/g, 'e').replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o').replace(/[ùúûü]/g, 'u').replace(/[ç]/g, 'c')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export async function POST(request: NextRequest) {
  const { secret, name, city = 'Casablanca', email, phone, address, description, cuisine_tags, avg_price_mad, rating, image_url } = await request.json()

  if (secret !== ADMIN_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const supabase = getAdminClient()

  // Check if restaurant already exists
  const { data: existing } = await supabase
    .from('restaurants')
    .select('id, name')
    .ilike('name', name)
    .eq('city', city)
    .maybeSingle()

  if (existing) {
    return NextResponse.json({ skipped: true, id: (existing as { id: string }).id, message: `Déjà existant: ${name}` })
  }

  // Get the Pro plan ID
  const { data: planData } = await supabase
    .from('subscription_plans')
    .select('id')
    .eq('name', 'pro')
    .single()
  const planId = planData ? (planData as { id: string }).id : null

  // Create placeholder auth user
  const baseSlug = makeSlug(name)
  const placeholderEmail = email ?? `${baseSlug}@tablein.ma`
  const placeholderPassword = `${baseSlug.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`

  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: placeholderEmail,
    password: placeholderPassword,
    email_confirm: true,
    user_metadata: { full_name: name },
  })

  let userId: string

  if (authError) {
    if (authError.message?.includes('already registered') || authError.message?.includes('already been registered')) {
      const { data: users } = await supabase.auth.admin.listUsers()
      const existingUser = users?.users?.find(u => u.email === placeholderEmail)
      if (!existingUser) {
        return NextResponse.json({ error: `Auth error: ${authError.message}` }, { status: 500 })
      }
      userId = existingUser.id
    } else {
      return NextResponse.json({ error: `Auth error: ${authError.message}` }, { status: 500 })
    }
  } else if (!authData.user) {
    return NextResponse.json({ error: 'No user returned' }, { status: 500 })
  } else {
    userId = authData.user.id
  }

  // Wait a moment for the profile trigger to fire
  await new Promise(r => setTimeout(r, 500))

  // Ensure unique slug
  let slug = baseSlug
  const { data: slugCheck } = await supabase.from('restaurants').select('id').eq('slug', slug).maybeSingle()
  if (slugCheck) slug = `${baseSlug}-${Date.now().toString(36)}`

  // Create the restaurant
  const { data: resto, error: restoErr } = await supabase.from('restaurants').insert({
    owner_id: userId,
    name,
    slug,
    city,
    phone: phone ?? null,
    address: address ?? null,
    description: description ?? null,
    cuisine_tags: cuisine_tags ?? [],
    avg_price_mad: avg_price_mad ?? null,
    rating: rating ?? null,
    image_url: image_url ?? null,
    is_active: true,
  }).select('id').single()

  if (restoErr) return NextResponse.json({ error: restoErr.message }, { status: 500 })

  const restoId = (resto as { id: string }).id

  // Create default time slots (all 7 days, 12h-22h)
  const slots = []
  for (let day = 0; day <= 6; day++) {
    for (let hour = 12; hour <= 21; hour++) {
      slots.push({
        restaurant_id: restoId,
        day_of_week: day,
        start_time: `${String(hour).padStart(2, '0')}:00`,
        end_time: `${String(hour + 1).padStart(2, '0')}:00`,
        capacity: 20,
        is_active: true,
      })
    }
  }
  await supabase.from('time_slots').insert(slots)

  // Create a trial subscription
  if (planId) {
    const trialEnd = new Date()
    trialEnd.setDate(trialEnd.getDate() + 30)
    await supabase.from('subscriptions').insert({
      restaurant_id: restoId,
      plan_id: planId,
      status: 'trial',
      trial_ends_at: trialEnd.toISOString(),
      current_period_end: trialEnd.toISOString(),
    })
  }

  return NextResponse.json({
    success: true,
    id: restoId,
    name,
    email: placeholderEmail,
    password: placeholderPassword,
  })
}
